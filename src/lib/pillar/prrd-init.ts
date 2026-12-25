/**
 * `prrdgrep init [--scope project|local|user]` — bootstrap an EMPTY PRRD (TRDD-H4MWHRP0).
 *
 * WHY this verb exists. The installed rules require a PRRD before rules, specs or TRDDs can be written,
 * forbid hand-creating one (PRRD G12.1: every write goes through the tool), and the tool had no verb that
 * creates the document — so an agent in a project with no PRRD had no legal move and sat idle (USER,
 * 2026-11-03: "the agents are stuck in the loop and remain idle"). `init` is that move: it creates the
 * scope's design/ tree and a PRRD.md holding NO rules, only the two tier headings `prrdgrep add` writes
 * under. A PRRD with no rules imposes nothing, so creating one needs no USER requirements and no --user.
 *
 * NEVER OVERWRITES. Every folder and the PRRD.md are created only when absent (PRRD.md with the exclusive
 * `wx` flag, so two concurrent inits cannot both write); whatever already exists is left byte-identical
 * and reported as `kept`. A second run is therefore a no-op that exits 0 — the bootstrap is idempotent.
 *
 * PRRD-ONLY. specgrep and trddgrep get no `init`: their corpora have no fixed document to create, and
 * this verb already creates their folders (specs/, proposals/, tasks/, archived/) as part of the tree.
 *
 * Every path comes from the existing resolvers — `corpusRootFor` (kinds.ts) per kind and scope, and the
 * caller's `findDesignRoot` / `userDesignRoot` answer — so a change to where a scope lives (C10,
 * TRDD-0ZCS7AHD) changes init with it. No path is spelled here except the gitignore PATTERN, which is
 * text git reads, not a location.
 */
import fs from 'fs'
import path from 'path'
import { spawnSync } from 'child_process'
import {
  DESIGN_DIRNAME,
  corpusRootFor,
  LOCAL_SCOPE_SUFFIX,
  PRRD_DOCUMENT_NAME,
  PRRD_KIND,
  PRRD_TIER_HEADING,
  SPEC_KIND,
  TRDD_KIND,
  TRDD_ZONES,
  type CorpusScope,
} from './kinds'
import { gitRoot } from './freshness'
import { defaultUserDesignRoot } from './user-design-root'
import { parseTrddIdentity } from '../trdd-vocabulary'
import { insertLines, type LineEdit, type ReplaceOpts } from './edit'
import { classedError } from './finish'
import { frontmatterClose, highestDeclaredNumber, HIGHEST_RULE_NUMBER_KEY, readNumberRecord, recordRaiseEdits } from './prrd-number-record'

/** The gitignore line that keeps the LOCAL scope out of every commit (ai-maestro#163). */
export const LOCAL_SCOPE_IGNORE_PATTERN = '.claude/local/'

/**
 * The gitignore line that keeps every LOCAL-named card out of every commit (TRDD-HTWXJ3HD, USER 2026-11-28): a card whose file
 * name ends in _localscope.md is LOCAL scope wherever it lies, so it is ignored by NAME, not by folder. The USER asked to ignore
 * files "in design/ ending with _localscope.md", so the line is scoped to any design/ folder: a foo_localscope.md outside design/
 * is not ours to ignore.
 */
export const LOCAL_SCOPE_FILE_IGNORE_PATTERN = `**/design/**/*${LOCAL_SCOPE_SUFFIX}.md`

/** The file-level frontmatter keys every prrdgrep write stamps (TRDD-4ITW1FQL), with their colon, as written in the file. Here, not in
 * cli.ts, because both cli.ts (prrdFileStampEdits) and upgradePrrd need them and this module may not import cli.ts. */
export const PRRD_VERSION_KEY = 'prrd-version:'
export const PRRD_UPDATED_KEY = 'updated:'

export interface InitStep {
  action: 'created' | 'kept' | 'gitignore-appended' | 'gitignore-already-ignored' | 'gitignore-no-git' | 'project-id'
  /** A filesystem path, except for 'project-id', whose value is the id written into the PRRD. */
  path: string
}

export interface InitResult {
  scopeDesignDir: string
  prrdPath: string
  steps: InitStep[]
  /** Conditions the caller must print on stderr: init still succeeded, but something the user should know did not happen. */
  warnings: string[]
}

/**
 * The `project-id:` value for a project folder name, in the one shape readProjectId (lib/trdd-create.ts)
 * accepts: `^[A-Za-z0-9][A-Za-z0-9._-]*$`. Every run of other characters becomes one `-`, then leading
 * non-alphanumerics are dropped; a name with nothing left (`---`, `!!!`) yields null.
 * WHY derive it at all (TRDD-H4MWHRP0): a PRRD with no project-id makes `trddgrep new` without --author
 * refuse ("this corpus has no project-id in its PRRD"), so the bootstrap left the very next write blocked.
 * WHY null rather than a placeholder: an invented id would bind every future card to a board that does not
 * exist, which is worse than the absence (the same argument readProjectId makes for its strict shape).
 * WHY the YAML-scalar refusal (TRDD-H4MWHRP0 review of 2a803bc): the value is written UNQUOTED, because
 * readProjectId rejects a quoted one, so a YAML parser would read `123`, `1e3`, `0x1F`, `1.5`, `1_000`,
 * `2026-11-04` (a js-yaml date), `true`/`no`/`on`/`y` or `null` (any case) as a number, date, boolean or
 * null, not the string the regex reader sees. Those names yield null; quoting is not an option.
 * WHY parseTrddIdentity: the id exists to be the X of `main-agent@X`, so that grammar is the final gate —
 * an id it refused would let init write a project-id no author could ever be derived from.
 */
export function normalizeProjectId(name: string): string | null {
  const id = name.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[^A-Za-z0-9]+/, '')
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) return null
  if (YAML_NON_STRING_SCALAR.some((re) => re.test(id))) return null
  return parseTrddIdentity(`main-agent@${id}`)?.kind === 'main-agent' ? id : null
}

/**
 * The names a PRRD-less corpus is checked against, its own name first: the name of its project folder, normalized the same
 * way normalizeProjectId normalizes the name init writes, so an invented `main-agent@X` is refused.
 * WHY the folder name and not the absence of a check (MBRMTQP5): a corpus with no PRRD project-id used to
 * accept any well-formed `main-agent@X`, and an identity field is write-once, so an invented project name
 * became permanent on the card. A name that normalizes to nothing (null) still accepts any well-formed id,
 * which is the one case no comparison can decide.
 *
 * With no Git repository the project is the folder that holds `design`, and for a LOCAL root the folder that holds `.claude/local/design`
 * (TRDD-H5RISNDC). It used to be the design folder itself, so every such project was called "design". Cards signed with that name exist,
 * so it is still accepted there, as the second name. A LOCAL root under `.claude/projects` keeps "design": the name of its folder spells the
 * whole path of the project, account name included, and would stand in every card as its author.
 */
export function corpusProjectNames(designDir: string): string[] {
  const checkout = mainCheckoutRoot(designDir)
  const dir = path.resolve(designDir)
  const names = [path.basename(checkout ?? projectFolderOf(dir)), ...(checkout === null ? [path.basename(dir)] : [])]
  return [...new Set(names.map(normalizeProjectId).filter((name) => name !== null))]
}

function projectFolderOf(designDir: string): string {
  if (path.basename(designDir) !== DESIGN_DIRNAME) return designDir
  const holder = path.dirname(designDir)
  if (path.dirname(holder).endsWith(path.join(path.sep, '.claude', 'projects'))) return designDir
  return holder.endsWith(path.join(path.sep, '.claude', 'local')) ? path.dirname(path.dirname(holder)) : holder
}

/**
 * Plain scalars that YAML 1.1 or 1.2 resolves to a non-string, restricted to the characters the id shape
 * allows (no sign, no leading dot, no colon, no `~`, so `.inf`, `+1`, `1:20` and `~` cannot reach here).
 */
const YAML_NON_STRING_SCALAR: RegExp[] = [
  /^(true|false|yes|no|on|off|y|n|null)$/i, // booleans (1.1 and 1.2) and null
  /^0x[0-9a-f_]+$/i, // hex int
  /^0o[0-7_]+$/i, // octal int (1.2); a leading-0 octal (1.1) is caught by the decimal form below
  /^0b[01_]+$/i, // binary int (1.1)
  /^[0-9][0-9_]*(\.[0-9_]*)?(e[-+]?[0-9]+)?$/i, // decimal int and float, exponent optional
  /^[0-9]{4}-[0-9]{1,2}-[0-9]{1,2}$/, // date (1.1 timestamp, js-yaml default schema)
]

/**
 * ISO 8601 with the local offset, no colon (`2026-11-03T23:08:01+0100`), the `updated:` form the anatomy
 * uses. WHY a local copy: the same helper (`isoLocal`) lives in lib/trdd-store.ts, which this change may
 * not touch and which would pull the whole TRDD store into the prrdgrep bundle for one date format.
 * Exported (TRDD-4JWNJQEE) so `prrdgrep set` stamps `updated` with this one helper: a second copy of the format would drift.
 */
export function isoLocalNow(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const offMin = -d.getTimezoneOffset() // getTimezoneOffset is inverted (UTC − local)
  const abs = Math.abs(offMin)
  const off = `${offMin >= 0 ? '+' : '-'}${pad(Math.floor(abs / 60))}${pad(abs % 60)}`
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${off}`
}

/**
 * The zero-rule PRRD: the anatomy's frontmatter, its title, one paragraph, then the GOLDEN and SILVER
 * headings with no rules, each section closed by `---`. WHY the closing dividers: `add` places a rule at
 * the end of its tier section, and a divider gives both sections an explicit end. WHY no §0 / §I: the
 * anatomy's §0 lists read-only MIRRORS ("every PRRD that has read-only mirrors"), a new PRRD has none
 * (`mirrors: []`), and lint checks neither section.
 */
export function prrdSkeleton(project: string, canonicalSource: string, projectId: string | null, now: Date = new Date()): string {
  return [
    '---',
    'prrd-version: 0.1',
    `updated: ${isoLocalNow(now)}`,
    // JSON-quoted: a directory name can hold `: ` or `#`, which would break the YAML.
    `project: ${JSON.stringify(project)}`,
    // Unquoted on purpose: readProjectId accepts only the bare `[A-Za-z0-9][A-Za-z0-9._-]*` shape; normalizeProjectId
    // refuses the forms in that shape a YAML parser would read as a number, date, boolean or null.
    // Omitted (never empty) when the folder name normalizes to nothing — an empty value is unparseable there.
    ...(projectId === null ? [] : [`project-id: ${projectId}`]),
    `canonical-source: ${JSON.stringify(canonicalSource)}`,
    'mirrors: []',
    // WHY (TRDD-RY9I7EKB): a rule number is never reused, but `add` used max(declared)+1, so deleting the highest rule
    // handed its number out again. This record keeps the highest number ever declared. WHY inside the PRRD and not a sidecar
    // file or git history: the PRRD may not be in git, and the record must land in the same locked write as the deletion.
    'highest-rule-number: 0',
    '---',
    '',
    '# Project Requirements & Rules',
    '',
    // WHY (TRDD-7CYLO416): this line is copied into every new PRRD and nothing rewrites it when `add` runs, so it must stay true at any rule
    // count. The old wording ("holds no rules yet ... until a rule is added") was false from the first add on. Keep the meaning only:
    // the rules are the entries of the tier lists below, and empty lists mean no project rules. Never state a count or a "yet" here.
    'The rules of this project are the entries of the two tier lists below; while both lists are empty there are no project rules here. Create a rule',
    'with `prrdgrep add silver "<text>"`; golden rules are the USER\'s (`prrdgrep add golden "<text>" --user`).',
    '',
    PRRD_TIER_HEADING.golden,
    '',
    '---',
    '',
    PRRD_TIER_HEADING.silver,
    '',
    '---',
    '',
  ].join('\n')
}

/** mkdir one level, or report it kept. A non-directory in the way is refused, never replaced. */
function ensureDir(dir: string, recursive: boolean, steps: InitStep[]): void {
  try {
    fs.mkdirSync(dir, { recursive: false })
    steps.push({ action: 'created', path: dir })
    return
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code === 'ENOENT' && recursive) {
      // Missing ancestors (the LOCAL scope's .claude/local): create the chain, then this level.
      fs.mkdirSync(path.dirname(dir), { recursive: true })
      return ensureDir(dir, false, steps)
    }
    if (code !== 'EEXIST') throw err
  }
  if (!fs.statSync(dir).isDirectory()) {
    throw classedError('RULE', `init refused: ${dir} exists and is not a directory — nothing there was changed`)
  }
  steps.push({ action: 'kept', path: dir })
}

/** The pattern was appended but git still would not ignore the probe path (the .gitignore was restored). A distinct class so `init` can degrade it to a warning while `new --local` refuses (TRDD-HTWXJ3HD). */
export class IgnoreNotAchievedError extends Error {
  readonly errorClass = 'FAILED'
}
/** `git check-ignore` on a path: true when an ignore rule covers it. Exit 128 is a git fault, thrown (message prefixed with `refusal`, the verb that refuses). */
function isIgnored(projectRoot: string, relPath: string, refusal: string): boolean {
  const r = spawnSync('git', ['-C', projectRoot, 'check-ignore', '-q', '--', relPath], { encoding: 'utf8' })
  if (r.status === 0) return true
  if (r.status === 1) return false
  throw classedError('FAILED', `${refusal}: git check-ignore failed in ${projectRoot}: ${(r.stderr || r.error?.message || '').trim()}`)
}

/**
 * Make sure a pattern's files cannot be committed. Runs BEFORE any covered file exists, so there is no
 * moment in which machine-private files sit unignored. An existing ignore rule (`.claude/`, `.claude/local/`,
 * or anything else that covers the probe path) is respected and nothing is appended; otherwise the pattern is
 * appended to `<gitignoreDir>/.gitignore` (created if absent) and the result is re-checked.
 *
 * WHY generalized (TRDD-HTWXJ3HD, USER 2026-11-28: "automatically add a rule to the gitignore that will ignore all files ...
 * ending with _localscope.md"): the LOCAL-scope folder rule and the `LOCAL_SCOPE_FILE_IGNORE_PATTERN` file rule need the SAME
 * append-then-`git check-ignore`-then-refuse sequence, and a second copy of it would drift. `probeRel` is a path (relative to
 * `gitignoreDir`) the pattern must cover; it may not exist yet, check-ignore decides on the name alone. `noGitWarning` is
 * pushed on stderr when `gitignoreDir` is in no repository (init creates the files anyway; a mint never calls this then).
 */
export function ensurePatternIgnored(
  gitignoreDir: string,
  pattern: string,
  probeRel: string,
  refusal: string,
  steps: InitStep[],
  warnings: string[],
  noGitWarning: string | null,
): void {
  const gitignore = path.join(gitignoreDir, '.gitignore')
  if (gitRoot(gitignoreDir) === null) {
    steps.push({ action: 'gitignore-no-git', path: gitignoreDir })
    // NOT a refusal: with no repository nothing can commit the files, so creating them is safe today.
    // But it is said on stderr, never only as a step line, because a later `git init` would leave them
    // unignored and nothing re-runs this check then.
    if (noGitWarning !== null) warnings.push(noGitWarning)
    return
  }
  if (isIgnored(gitignoreDir, probeRel, refusal)) {
    steps.push({ action: 'gitignore-already-ignored', path: gitignore })
    return
  }
  const existed = fs.existsSync(gitignore)
  const before = existed ? fs.readFileSync(gitignore, 'utf8') : ''
  const sep = before === '' || before.endsWith('\n') ? '' : '\n'
  fs.appendFileSync(gitignore, `${sep}${pattern}\n`)
  if (!isIgnored(gitignoreDir, probeRel, refusal)) {
    // A later negation (`!pattern`) or a nested .gitignore can still un-ignore it; refusing here
    // keeps a private file from being created in a place git would commit.
    // Restore what this call changed, so a refused mint or init leaves the .gitignore as it found it (a file this call created is removed).
    if (!existed) fs.rmSync(gitignore, { force: true })
    else fs.writeFileSync(gitignore, before)
    throw new IgnoreNotAchievedError(`${refusal}: appended ${pattern} to ${gitignore} but git still does not ignore ${probeRel}`)
  }
  steps.push({ action: 'gitignore-appended', path: gitignore })
}

/**
 * `fix` renames a card to a _localscope.md name (TRDD-HTWXJ3HD): inside a git work tree that name must be ignored BEFORE the card
 * has it, the same guarantee `new --local` gives, through the same writer (`ensurePatternIgnored`). `cardFile` is the TARGET
 * path; its folder exists. Returns what happened: 'no-git' (no repository: nothing can commit it), 'already-ignored', 'appended', or,
 * for a dry run, 'would-append' (nothing written). Throws IgnoreNotAchievedError when git still would not ignore the name after
 * the append (the .gitignore is restored): the caller must then NOT rename.
 */
export function ensureLocalCardIgnored(cardFile: string, dryRun: boolean): 'no-git' | 'already-ignored' | 'appended' | 'would-append' {
  const dir = path.dirname(cardFile)
  const root = gitRoot(dir)
  if (root === null) return 'no-git'
  const probe = path.relative(root, path.join(fs.realpathSync(dir), path.basename(cardFile)))
  if (isIgnored(root, probe, 'git ignore check')) return 'already-ignored'
  if (dryRun) return 'would-append'
  ensurePatternIgnored(root, LOCAL_SCOPE_FILE_IGNORE_PATTERN, probe, 'git ignore check', [], [], null)
  return 'appended'
}

/** The LOCAL scope's folder rule (`.claude/local/`), through the one writer above. */
function ensureLocalIgnored(projectRoot: string, prrdPath: string, steps: InitStep[], warnings: string[]): void {
  ensurePatternIgnored(
    projectRoot,
    LOCAL_SCOPE_IGNORE_PATTERN,
    path.relative(projectRoot, prrdPath),
    'init refused',
    steps,
    warnings,
    `${projectRoot} is not a git repository, so ${LOCAL_SCOPE_IGNORE_PATTERN} was NOT added to a .gitignore — ` +
      `if you run git init here later, add ${LOCAL_SCOPE_IGNORE_PATTERN} to .gitignore before the first commit`,
  )
}

/**
 * The MAIN checkout of the repository holding `dir`, or null when `dir` is in no git repository.
 * WHY not the toplevel (TRDD-H4MWHRP0 reviews of 2a803bc and 60f5500): in a linked worktree
 * `--show-toplevel` is the worktree folder, so init recorded the worktree name (`wt-folder`) as the
 * project-id instead of the project name every other checkout of the same repository records.
 * WHY `--git-common-dir` and not `git worktree list --porcelain`: rev-parse prints ONE path on one line,
 * so a path with spaces needs no parsing, while the worktree list must be split into records to find the
 * first `worktree ` entry — the parse class freshness.ts already names as a defect source here.
 * The common dir is `<main>/.git` for the main checkout and every linked worktree; any other name (a
 * submodule `.git/modules/<x>`, a separate or bare git dir) has no `.git`-parent checkout, so the
 * toplevel stays the answer there. path.resolve handles the relative `.git` form git prints in the main
 * checkout without needing `--path-format=absolute` (git 2.31+).
 */
function mainCheckoutRoot(dir: string): string | null {
  const top = gitRoot(dir)
  if (top === null) return null
  const r = spawnSync('git', ['-C', dir, 'rev-parse', '--git-common-dir'], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`init refused: git rev-parse --git-common-dir failed in ${dir}: ${(r.stderr || r.error?.message || '').trim()}`)
  // Strip only the line end: trim() would also eat trailing spaces that belong to the path.
  const commonDir = path.resolve(dir, r.stdout.replace(/\r?\n$/, ''))
  return path.basename(commonDir) === '.git' ? path.dirname(commonDir) : top
}

/**
 * Create one scope's design tree and its empty PRRD.
 *
 * `designDir` is what the caller resolved: the PROJECT design/ dir for `project` and `local` (corpusRootFor
 * derives the local root from its parent), the `userDesignRoot(env, home)` answer for `user`, where `home` is the
 * same home the caller passes here (never re-read, so the two cannot disagree). For `user`, when that
 * answer is the DD6 default (<home>/.claude/3-pillars/design), init creates 3-pillars/ and design/ (plan
 * DD3 allows exactly those two levels) but never <home>/.claude itself. Any other USER root (a
 * PILLARS_USER_DESIGN_DIR override) gets only design/ created, and a missing parent is refused: creating it would
 * invent a folder this tool does not own.
 */
export function initPrrdScope(scope: CorpusScope, designDir: string, home: string, now: Date = new Date()): InitResult {
  const requirementsDir = corpusRootFor(designDir, PRRD_KIND, scope)
  const scopeDesignDir = path.dirname(requirementsDir)
  const prrdPath = path.join(requirementsDir, PRRD_DOCUMENT_NAME)
  const steps: InitStep[] = []
  const warnings: string[] = []

  // The root the PRRD belongs to: the project for project/local, the user root for user.
  const ownerRoot = scope === 'local' ? path.dirname(designDir) : path.dirname(scopeDesignDir)
  if (scope === 'user') {
    const isDir = (p: string) => {
      try {
        return fs.statSync(p).isDirectory()
      } catch {
        return false
      }
    }
    // WHY `home` comes from the caller (TRDD-H4MWHRP0 review of 60f5500): the caller resolved designDir with
    // userDesignRoot(env, home); reading os.homedir() here again compared that answer with a DIFFERENT home's
    // DD6 root whenever the two differed, so a caller with an explicit home got the override refusal instead
    // of the DD6 creation. One home, read once by the caller, decides both.
    if (path.resolve(scopeDesignDir) === defaultUserDesignRoot(home)) {
      // WHY create here (TRDD-H4MWHRP0 review of 2a803bc): on a host with no ~/.claude/3-pillars yet the
      // old refusal told the user to make the folder by hand — a dead end for an agent, the very loop init
      // exists to break. The Claude home is the one level init must find, not make.
      const claudeHome = path.dirname(ownerRoot)
      if (!isDir(claudeHome)) {
        throw classedError(
          'NOT-FOUND',
          `init refused: ${claudeHome} does not exist — init creates ${path.basename(ownerRoot)}/design under the ` +
            'Claude home, never the Claude home itself (or set PILLARS_USER_DESIGN_DIR to place the USER root elsewhere)',
        )
      }
      ensureDir(ownerRoot, false, steps)
    } else if (!isDir(ownerRoot)) {
      throw classedError(
        'NOT-FOUND',
        `init refused: ${ownerRoot}, the parent of the USER design root ${scopeDesignDir} (PILLARS_USER_DESIGN_DIR), ` +
          'does not exist — init creates only design/ under it, so point PILLARS_USER_DESIGN_DIR at a folder whose parent exists',
      )
    }
  }
  if (scope === 'local') ensureLocalIgnored(ownerRoot, prrdPath, steps, warnings)
  // TRDD-HTWXJ3HD: the PROJECT scope also ignores LOCAL_SCOPE_FILE_IGNORE_PATTERN, as one more reported step, so a LOCAL-named card minted
  // here later (trddgrep new --local) is never tracked. The probe is a name that does not exist; check-ignore decides on the name.
  // No no-git warning: a mint re-ensures the rule itself, and a project with no repository has nothing to commit to.
  if (scope === 'project') {
    const probe = path.join(corpusRootFor(designDir, TRDD_KIND, scope), 'tasks', `probe${LOCAL_SCOPE_SUFFIX}.md`)
    // A corpus folder not named design/ is outside the USER's `**/design/**` rule: init must still bootstrap (refusing would recreate the
    // dead end TRDD-H4MWHRP0 closed), so that one outcome is a stderr warning; `trddgrep new --local` refuses there. Git faults still throw.
    try {
      ensurePatternIgnored(ownerRoot, LOCAL_SCOPE_FILE_IGNORE_PATTERN, path.relative(ownerRoot, probe), 'init refused', steps, warnings, null)
    } catch (err) {
      if (!(err instanceof IgnoreNotAchievedError)) throw err
      // The message carries the writer's "init refused:" prefix; init did NOT refuse, so it is dropped from the warning.
      warnings.push(`${err.message.replace(/^init refused: /, '')} — LOCAL-named cards (_localscope.md) in this corpus are NOT ignored, and trddgrep new --local will refuse here`)
    }
  }

  ensureDir(scopeDesignDir, scope !== 'user', steps)
  const subdirs = [
    requirementsDir,
    corpusRootFor(designDir, SPEC_KIND, scope),
    ...TRDD_ZONES.map((z) => path.join(corpusRootFor(designDir, TRDD_KIND, scope), z)),
  ]
  for (const d of subdirs) ensureDir(d, false, steps)

  const canonicalSource = path.relative(ownerRoot, prrdPath).split(path.sep).join('/')
  const project = scope === 'user' ? 'user' : path.basename(path.resolve(ownerRoot))
  // project-id from the PROJECT folder name: the MAIN checkout's basename when there is one, so a linked worktree
  // records the project, not its own folder (see mainCheckoutRoot; with --design-dir
  // the owner root is just the design/ parent, which can be a subfolder of the project), else the owner root.
  // LOCAL carries it too: trddgrep resolves the `main-agent@<project-id>` author from the PRRD of the
  // corpus it writes to, while createTrdd writes `project-id:` onto a card only when the card's scope is
  // project — so a local card stays without one (the overlay forbids it there). USER has no project.
  const projectId = scope === 'user' ? null : normalizeProjectId(path.basename(mainCheckoutRoot(ownerRoot) ?? path.resolve(ownerRoot)))
  try {
    // 'wx' = O_CREAT|O_EXCL: of two concurrent inits exactly one creates the file, the other gets EEXIST → kept.
    fs.writeFileSync(prrdPath, prrdSkeleton(project, canonicalSource, projectId, now), { flag: 'wx' })
    steps.push({ action: 'created', path: prrdPath })
    // A step line, not silence: the id is a GUESS from the folder name, and every card trddgrep mints here
    // without --author is bound to it, so the user must see which one was chosen (TRDD-H4MWHRP0 review).
    if (projectId !== null) steps.push({ action: 'project-id', path: projectId })
    if (scope !== 'user' && projectId === null) {
      warnings.push(
        'no project-id written: the project folder name normalizes to nothing in the accepted shape ' +
          '([A-Za-z0-9][A-Za-z0-9._-]*), or to a form YAML reads as a number, date, boolean or null, ' +
          'so trddgrep new needs an explicit --author in this corpus',
      )
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
    steps.push({ action: 'kept', path: prrdPath })
  }
  return { scopeDesignDir, prrdPath, steps, warnings }
}

/** The PRRD opens a frontmatter fence that is never closed, so `highest-rule-number` has no place to live; nothing was changed. */
export class PrrdNoFrontmatterError extends Error {
  readonly errorClass = 'RULE'
}

/** Internal: the frontmatter already carries a record at or above the highest declared number, prrd-version and updated:. Thrown before the write, so the file stays byte-identical. */
class UpToDate extends Error {}

/**
 * `prrdgrep init --upgrade` (TRDD-RY9I7EKB): add `highest-rule-number: <N>` to an existing PRRD that lacks it, raise a record that is below N
 * (TRDD-8ATC3ZGW), and (TRDD-4ITW1FQL) add a missing `prrd-version:` or `updated:` line; the write stamps both through `stamp` (cli.ts
 * prrdFileStampEdits), like every PRRD write. N is the highest rule number the file declares. Returns `upgraded`, or `kept` when the record is
 * at or above N and the other two lines are already there (file untouched). Throws PrrdNoFrontmatterError when line 1 opens a fence that is
 * never closed, and NumberRecordError when the record line is there but its value is not a non-negative integer.
 *
 * WHY a PRRD with NO frontmatter gets one (coordinator ruling after increment 1): `edit` refuses to remove a rule from a PRRD that
 * has no record, because the number could then be reused, and its advice is "run init --upgrade". If upgrade also refused a
 * frontmatter-less PRRD (a zero-byte file, or prose first), such a PRRD could never delete a rule at all. So when line 1 is not a
 * fence the lines `---`, `prrd-version:`, `updated:`, `highest-rule-number: <N>`, `---` are inserted at the top and the rest of the file is untouched.
 * An UNCLOSED fence is different: the file already claims frontmatter, and adding fences around it would guess where it ends.
 * WHY everything is decided INSIDE the plan callback: it runs on the lines read under the lock, so a peer `add` cannot
 * move the highest number between the decision and the write. WHY N is the highest number declared ANYWHERE in the
 * file, counted by highestDeclaredNumber (the one count `add` and `edit` use, fenced lines included): the pre-write gate's uniqueness check
 * counts a fenced declaration, so a record lower than one would let `add` mint a number the gate then refuses.
 * WHY a record BELOW N is raised (TRDD-8ATC3ZGW): a record lower than a declared number is a claim the file contradicts, and the lint of
 * TRDD-YYIJ5MIF (the coming lint) will report it, with this verb as its repair. A record at or above N is kept: a record above N is legal,
 * because a deleted rule's number stays retired, so the upgrade must not lower it.
 * WHY one write: when a block is inserted, the record's raise is a derived edit of that same locked write; when
 * nothing else is missing the record line is replaced in place (removeIndex drops the old line in the same write), so no peer can see the
 * record between two writes.
 * WHY `opts` comes from the caller: it carries the same lock key and pre-write check `add` passes, which are built from
 * cli.ts helpers; importing them here would make this module and cli.ts import each other.
 * WHY `kept` is a throw: insertLines writes whenever the plan returns lines, and a throw before the write leaves the
 * file byte-identical and releases the lock. A record line whose value is malformed is NOT `kept`: readNumberRecord throws NumberRecordError out of
 * the plan, the file stays byte-identical and the caller exits 2 with that message (it names the line); upgrade never overwrites a value it cannot read.
 */
export async function upgradePrrd(
  prrdPath: string,
  opts: ReplaceOpts,
  stamp: (lines: readonly string[], inserted: readonly string[]) => LineEdit[],
): Promise<'upgraded' | 'kept'> {
  const source = PRRD_KIND.source
  if (source.mode !== 'per-line') throw new Error('PRRD kind is not a per-line pillar')
  const { declarationRe, idFromMatch } = source
  // The stamp edits that land on lines the file already has, mapped to the line numbers insertLines read; the plan fills it, and the
  // deriveEdits hook below (called by insertLines right after the plan, inside the same lock) hands it over.
  let existingStamps: LineEdit[] = []
  try {
    await insertLines(
      prrdPath,
      (lines) => {
        const close = frontmatterClose(lines)
        // WHY a fence is `---` OR `---\r`: see frontmatterClose. Line 0 that IS a fence with no closing fence is the refused case.
        const opensFence = (lines[0] ?? '').replace(/\r$/, '') === '---'
        if (close < 0 && opensFence) {
          throw new PrrdNoFrontmatterError(
            `${prrdPath} has no YAML frontmatter (line 1 opens a fence that is never closed), so there is no place for ${HIGHEST_RULE_NUMBER_KEY.slice(0, -1)} — nothing was changed`,
          )
        }
        // WHY no catch: a record line with an unreadable value is a broken file, not a present record. readNumberRecord throws NumberRecordError,
        // which propagates out of the plan (before the write, file byte-identical) and the caller exits 2 with its message, which names the line.
        // Returning `kept` here hid the broken line behind a success status; the project rule is fail fast.
        const record = readNumberRecord(lines)
        // TRDD-8ATC3ZGW: the same count `add` and `edit` make, fenced lines included.
        const maxNumber = highestDeclaredNumber(lines, declarationRe, idFromMatch)
        const recordLine = `${HIGHEST_RULE_NUMBER_KEY} ${maxNumber}`
        const keyAt = (key: string) => lines.findIndex((l, i) => i > 0 && i < close && l.replace(/\r$/, '').startsWith(key))
        const versionAt = keyAt(PRRD_VERSION_KEY)
        const updatedAt = keyAt(PRRD_UPDATED_KEY)
        // TRDD-4ITW1FQL: the SEEDS of the missing file-level lines. The stamp below raises the seeded 0.1 by the scheme (1.0 when a golden
        // rule is declared, else 0.2: "the value the scheme gives a 0.1 PRRD for that write") and overwrites the placeholder 0 with the time
        // of the write, so no seed value ever lands.
        const versionSeed = `${PRRD_VERSION_KEY} 0.1`
        const updatedSeed = `${PRRD_UPDATED_KEY} 0`
        const recordIfMissing = record === null ? [recordLine] : []
        // WHY one contiguous block: insertLines inserts at ONE index. prrd-version goes right after the opening fence and updated: right
        // after prrd-version (TRDD-4ITW1FQL pin 5); a record missing at the same time joins that block, still inside the frontmatter, where
        // readNumberRecord finds it. Only a missing record alone keeps its old place, before the closing fence.
        // WHY the plan adds no \r of its own: insertLines gives inserted lines the document's ending (TRDD-M2PKDYCN), one rule in one place.
        let index: number
        let block: string[]
        let removeIndex: number | undefined
        if (close < 0) {
          index = 0
          block = ['---', versionSeed, updatedSeed, recordLine, '---']
        } else if (versionAt < 0) {
          index = 1
          block = [versionSeed, ...(updatedAt < 0 ? [updatedSeed] : []), ...recordIfMissing]
        } else if (updatedAt < 0) {
          index = versionAt + 1
          block = [updatedSeed, ...recordIfMissing]
        } else if (record === null) {
          index = close
          block = [recordLine]
        } else if (record.value < maxNumber) {
          // TRDD-8ATC3ZGW: nothing else is missing, so the record line is replaced in place; removeIndex drops the old line in the same write.
          index = record.index
          block = [recordLine]
          removeIndex = record.index
        } else {
          throw new UpToDate()
        }
        const removed = removeIndex === undefined ? 0 : 1
        // The upgrade is a PRRD write, so it stamps like every other one (TRDD-4ITW1FQL), with the ONE shared function the caller hands in.
        // It is run on the document as it will read after the write: the block at index, and the replaced line gone. An edit inside the block
        // rewrites the seed; any other is an edit of an existing line, renumbered from the view back to the lines read here.
        const view = [...lines.slice(0, index), ...block, ...lines.slice(index + removed)]
        existingStamps = []
        for (const e of stamp(view, block)) {
          const at = e.line - 1
          if (at >= index && at < index + block.length) block[at - index] = block[at - index].replace(e.expect, () => e.replace)
          else existingStamps.push({ ...e, line: at < index ? e.line : e.line - block.length + removed })
        }
        // TRDD-8ATC3ZGW: a record below N in a write that inserts other lines is raised by a derived edit, numbered in the lines as read.
        // When the record is replaced in place (removeIndex) it is already part of the block, so no derived edit is needed.
        if (record !== null && removeIndex === undefined) existingStamps.push(...recordRaiseEdits(lines, record, maxNumber))
        return { index, lines: block, removeIndex }
      },
      { ...opts, deriveEdits: () => existingStamps },
    )
  } catch (err) {
    if (err instanceof UpToDate) return 'kept'
    throw err
  }
  return 'upgraded'
}
