// design-guard (TRDD-SIADVR8L): a subagent never writes in a design folder. Pure decisions only; ./register.ts asks the
// file system and wires the hook.
//
// THE ORDER (USER, 2026-12-07, verbatim): "no subagent must write in the design folder. ever." and "add a mod that
// prevents subagents from writing into the design folder." A subagent may save in design_dev/, and only the main agent
// moves a file from there into design/ (placeOf).
//
// WHO IS REFUSED: a tool call the engine marks with an agentId (a subagent, a fork, a workflow's agent, a teammate in this
// process). Seen live on 2.1.337: tool.call carries it for a subagent and for a fork, never for the main agent. Nothing a
// subagent can write (a prompt, a name, an environment variable, a command) is read to decide who it is, so no text can
// earn an exemption.
//
// WHO PASSES:
// - the main agent;
// - an automation's own write ($.fs, $.process, or a mod's $.tool.call, which runs in the main loop): none of them raises a
//   tool.call with an agentId. A subagent's call that starts one of this plugin's own is refused (AUTOMATIONS);
// - an agent a mod started ($.agent.spawn) while no subagent that is not exempt is at work (exemptAs, which says what it
//   cannot tell). It may write in design and no more: what starts a mod, the switches and a Claude session stay refused
//   to it. A janitor agent the main agent starts is refused in every turn, a cron turn included (an open gap).
//
// A GUARD, NOT A SANDBOX. The shell part reads the text of a command; it does not run it. What gets past it:
// - a script in another language (python x.py), make, npm run, or a shell file run by a name without .sh: only its name
//   is seen. A shell file the command sources (. or source), gives to a shell (bash x.sh) or runs by a .sh path is read
//   with it (TRDD-SIADVR8L point 6), and one it cannot read makes the call unsure;
// - a path built at run time by a program, or kept in a variable of a sourced file that names no design folder there;
// - a patch file given to git apply or patch, and what git merge, pull, rebase or a branch switch changes;
// - a link a program other than ln makes and writes through in one call, a hard link made before this mod loaded, and
//   any program this reader does not know;
// - in a project that itself stands under a folder named design_dev, the folders named design other than the project's own
//   design/ (placeOf: under design_dev nothing else counts);
// - the index and .gitignore that the pillar CLIs write by themselves on a read verb (TRDD-3XJNZ7XG);
// - a tool of another plugin whose hook stands outside this one and answers without passing the call on: it never gets
//   here. A person can seat this plugin first (prependPlugins in their settings);
// - another plugin's automation set off by a subagent, and a process of its own that outlives the call;
// - turning this plugin off in its settings files, or editing a copy given with --plugin-dir: the claude plugin command,
//   the installed copies, the data folder and the list of installed plugins are refused (TRDD-SIADVR8L point 2);
// - a guard that is not loaded: the plugin off, its module failing to load, or the engine skipping a hook that failed in a
//   way its .catch does not see (failedHandler).
// What it refuses on purpose, and what it reads loosely (TRDD-F3A04NRW, 2026-12-27):
// - a sourced or run shell file longer than 16 KiB, or one whose writes the reader cannot place, makes the whole call
//   unsure, so a call that names a design folder is refused (source ~/.nvm/nvm.sh && ls design/tasks): read in one
//   command and write in another;
// - the text of a here-document that cat or tee only copies into a file is data: its paths count only when the call
//   also sources or runs a shell file, runs an interpreter or a program whose name cannot be read, writes anything else
//   or is unsure for another reason. A mkdir with words of its own joins the copy (mkdir -p "$R" && cat > "$R/x.md" <<EOF
//   passes); one with a substitution (mkdir -p "$(dirname "$F")", F not set by the command) does not, and such a call
//   that names a card is refused. A variable the command set counts as the text it was set to, however many steps deep,
//   and of the substitutions only dirname of such a word, date with a format of numbers and the main checkout from git
//   do (F="$OUT/x.md"; mkdir -p "$(dirname "$F")" && cat > "$F" <<EOF passes); a value from a program's output, read,
//   printf -v, a for loop, export or declare does not, and a variable set in two places stands for both values;
// - a program run by its path (the plugin's own trddgrep) is no change of the plugin, unless the text reads $_,
//   BASH_COMMAND or BASH_ARGV; a path given whole in a variable ("$N") that a delete or a move takes, in a folder that
//   holds the plugin's files, passes as it did before, and a name cut at such a part (part-$N) is refused as unsure;
// - the tool hint does not count a path that is only searched for or printed, and reads a Windows path with backslashes
//   (Claude Code was not seen to give one).
import type { SwitchDef } from '../switches/logic'

export const MOD = 'design-guard'
export const GUARD_SWITCH = 'design-guard.subagent-writes'

/** On by default. A subagent may not set it, and an off this plugin did not sign does not hold (../switches/logic.ts). */
export const SWITCH_DEF: SwitchDef = {
  id: GUARD_SWITCH,
  mod: MOD,
  label: 'Refuse a subagent that writes in a design folder',
  defaultOn: true,
  mainAgentOnly: true,
  guard: true,
}

/**
 * What a call can start in this plugin that ends in a write in design/: the command, and the switch that must be on for it
 * to write (none: it is refused whatever is on). requirements-drafts saves a draft (design/requirements-drafts/), and a
 * compaction of the main conversation saves a handoff (design/handoffs/). Both mods keep writing there; the owner's rule
 * of 2026-12-07 is that "a subagent must never be the one invoking explicitly the mods." Their other ways in are a
 * person's press, and a compaction of a subagent's own transcript, which saves nothing (handoffs/logic.ts, wantsHandoff).
 */
export type Automation = { command: string; switch: string | undefined }
export const AUTOMATIONS: readonly Automation[] = [
  { command: 'requirements-drafts-save', switch: 'requirements-drafts.save-command' },
  { command: 'requirements-drafts-pick', switch: 'requirements-drafts.picker' },
  // /requirements-drafts on switches on the three ways to save a draft.
  { command: 'requirements-drafts', switch: undefined },
  { command: 'compact', switch: 'handoffs.save' },
]

// ---- Paths -------------------------------------------------------------------------------------------------------

/** What makes a folder named design a corpus. isCorpusRoot (src/lib/pillar/index-decision.ts) is the CLIs' own test; a
 * hooks module cannot import it (it reads node's fs), and it does not count requirements/ and specs/. handoffs/ and
 * requirements-drafts/ are where this plugin's own mods write. */
export const ZONES: ReadonlySet<string> = new Set(['tasks', 'proposals', 'archived', 'requirements', 'specs', 'handoffs', 'requirements-drafts'])
const CARD = /^TRDD-.*\.md$/i

// Marks a word can hold, from the private use area: a command's own characters there are dropped before it is read. Made
// from their code points, so no invisible character sits in the source.
const mark = (n: number): string => String.fromCharCode(0xe000 + n)
/** A part of a word that cannot be read: a variable the command does not set, a command's output. */
export const OPEN = mark(0)
/** The project root, where a word names it by $CLAUDE_PROJECT_DIR or by git rev-parse --show-toplevel. */
export const ROOT = mark(1)
const STAR = mark(2)
const QUERY = mark(3)
const CLASS = mark(4)
const BRACE = mark(5)
const UNBRACE = mark(6)
const COMMA = mark(7)
const SPLIT = mark(8)
const MARKS = new RegExp(`[${mark(0)}-${mark(15)}]`, 'g')
const unmarked = (text: string): string => text.replace(MARKS, '')

/** `roots`: the folders that are a corpus whatever they hold (the USER root, the project's own design/), each also as its real path. */
export type Facts = { cwd: string; root: string; home: string | undefined; roots: readonly string[] }

/** The absolute spelling of a path, `..` and links still in it. A part that cannot be read stays as OPEN. */
export function absolute(path: string, facts: Pick<Facts, 'cwd' | 'root' | 'home'>): string {
  let full = /^[A-Za-z]:[\\/]/.test(path) || /^[A-Za-z]:[\\/]/.test(facts.cwd) ? path.replace(/\\/g, '/') : path
  if (facts.home !== undefined && /^~(?:\/|$)/.test(full)) full = facts.home + full.slice(1)
  if (full.startsWith(ROOT)) full = facts.root + full.slice(ROOT.length)
  if (!/^(?:\/|[A-Za-z]:\/)/.test(full) && !full.startsWith(OPEN)) full = `${facts.cwd}/${full}`
  return full.replace(/\/{2,}/g, '/')
}

/** The path with `.` and `..` folded as text. */
export function folded(path: string): string {
  const drive = /^[A-Za-z]:/.exec(path)?.[0] ?? ''
  const out: string[] = []
  for (const part of path.slice(drive.length).split('/')) {
    if (part === '..') out.pop()
    else if (part !== '' && part !== '.') out.push(part)
  }
  return `${drive}/${out.join('/')}`
}

export const within = (path: string, folder: string): boolean => {
  const [inner, outer] = [path.toLowerCase(), folder.toLowerCase().replace(/\/+$/, '')]
  return inner === outer || inner.startsWith(`${outer}/`)
}

const GLOBS = new RegExp(`[${STAR}${QUERY}${CLASS}]`)
/** A glob whose segments that can match "design" read as design, and whether the path is free of globs (its own spelling). */
export function unglobbed(path: string): { path: string; sure: boolean } {
  if (!GLOBS.test(path)) return { path, sure: true }
  const parts = path.split('/').map((part) => {
    if (!GLOBS.test(part)) return part
    const pattern = part
      .replace(/[.*+?^${}()|\\]/g, '\\$&')
      .replace(new RegExp(`${CLASS}[^\\]]*\\]`, 'g'), '.')
      .replaceAll(STAR, '.*')
      .replaceAll(QUERY, '.')
      .replaceAll(CLASS, '.')
    return new RegExp(`^${pattern}$`, 'i').test('design') ? 'design' : unmarked(part)
  })
  return { path: parts.join('/'), sure: false }
}


/**
 * Files whose change would switch the guard off or change it: this plugin's $.store, which keeps its switches (their
 * signature has no secret, so a subagent that writes the file could sign an off); and, since TRDD-SIADVR8L next package
 * point 2, its installed copies (plugins/cache/<marketplace>/3-pillars-tasks-management), its data folder
 * (plugins/data/3-pillars-tasks-management-*) and the list of installed plugins (plugins/installed_plugins.json). A write
 * that takes a folder holding one of them along is refused too (register.ts, guardRoots).
 *
 * TODO(TRDD-SIADVR8L, item 6 of the audit of 2026-12-07; waits for the owner's ruling, not active): the settings files
 * that load the plugin, the marketplace's own clone under plugins/marketplaces, and a folder given with --plugin-dir. Until
 * then a subagent that edits them gets past the guard (design-guard-logic.test.ts holds that the settings files pass).
 */
const GUARD_FILES: readonly RegExp[] = [
  /\/plugins\/store\/3-pillars-tasks-management_[^/]*$/i,
  /\/plugins\/cache\/[^/]+\/3-pillars-tasks-management(?:\/|$)/i,
  /\/plugins\/data\/3-pillars-tasks-management-[^/]+(?:\/|$)/i,
  /\/plugins\/installed_plugins\.json$/i,
]

/** What a path's spelling says: in a corpus, a file of the guard, or which folders named design must be looked at. */
export type Place = 'corpus' | 'guard' | { look: string[] }

/**
 * A path is in a corpus when a folder named design in it (any case: a case-insensitive disk opens DESIGN too) is followed
 * by a zone, is the LOCAL root (.claude/local/design), or holds a zone, which only a look can tell; or when it is in one of
 * `roots`, the folders that are a corpus whatever they hold: the USER root and the project's own design/ (projectDesignsOf).
 * Any other design folder with no zone in it is an ordinary folder (src/design and its UI assets, say). design/tasks/x
 * counts although design/ holds nothing yet: writing it would make the corpus. `sure` is false
 * for a path read from a glob, which proves nothing by its spelling.
 *
 * Under a folder named design_dev nothing counts: there a subagent may save proposals and mockups (USER, 2026-12-07: "A
 * subagent can still save the proposal files or mockups into the design_dev folder, and notify the main agent of the
 * path."). design/design_dev is not such a folder: the design in front of it counts first.
 */
export function placeOf(path: string, roots: readonly string[], sure = true): Place {
  if (GUARD_FILES.some((file) => file.test(path))) return 'guard'
  if (roots.some((root) => within(path, root))) return 'corpus'
  const parts = path.split('/')
  const names = parts.map((part) => part.toLowerCase())
  const look: string[] = []
  for (let i = 0; i < names.length && names[i] !== 'design_dev'; i++) {
    if (names[i] !== 'design') continue
    const local = names[i - 1] === 'local' && names[i - 2] === '.claude'
    if (sure && (local || ZONES.has(names[i + 1] ?? ''))) return 'corpus'
    look.push(parts.slice(0, i + 1).join('/'))
  }
  return { look }
}

/** Whether a folder named design holds what a corpus holds: a zone (a folder, or a link to one) or a card. */
export function holdsZone(entries: ReadonlyArray<{ name: string; kind: string }>): boolean {
  return entries.some((entry) => (entry.kind !== 'file' && ZONES.has(entry.name.toLowerCase())) || (entry.kind === 'file' && CARD.test(entry.name)))
}

/** The USER root: PILLARS_USER_DESIGN_DIR, else <home>/.claude/3-pillars/design (src/lib/pillar/user-design-root.ts). Both
 * are guarded: an override set for one command must not open the default one. */
export function userRootsOf(override: string | undefined, home: string | undefined, cwd: string): string[] {
  const roots = override === undefined || override === '' ? [] : [folded(absolute(override, { cwd, root: cwd, home }))]
  return home === undefined || home === '' ? roots : [...roots, folded(`${home}/.claude/3-pillars/design`)]
}

/**
 * The project's own design folder, at the session root and at the root of its git repository: a corpus whatever it holds.
 * Main agent's ruling, 2026-12-07, on the USER's "no subagent must write in the design folder. ever.": that order settles
 * the project's own design/; a folder named design elsewhere (src/design) counts only when it holds a zone (placeOf).
 */
export function projectDesignsOf(tops: ReadonlyArray<string | null | undefined>): string[] {
  return [...new Set(tops.flatMap((top) => (top === undefined || top === null || top === '' ? [] : [folded(`${top}/design`)])))]
}

// ---- What a call does --------------------------------------------------------------------------------------------

/** One path a call writes. tree: it and all beneath it go or change (rm -r, mv). repo: the git work tree around it. */
export type Write = { path: string; tree: boolean; repo: boolean }

/** A shell file a command sources or runs (TRDD-SIADVR8L point 6), and the folder the command stood in there (TRDD-F3A04NRW point 3). */
export type Source = { path: string; cwd: string }

/** What a call does, as far as its arguments tell. */
export type Reading = {
  by: 'file' | 'shell' | 'tool'
  writes: Write[]
  /** A write verb of a pillar CLI, such as `trddgrep set`. */
  cli: string | undefined
  /** It writes, and where it writes cannot be read. */
  unsure: boolean
  /** It starts a Claude session, which would write as a main agent, with a prompt about design or one that cannot be read. */
  session: boolean
  starts: Automation | undefined
  /** The paths it names, asked about only when `unsure`. */
  names: Set<string>
  /** Those of `names` it only searches for or prints, which the tool hint does not count (TRDD-F3A04NRW point 7). */
  said: Set<string>
  /** The paths of the programs it runs, kept apart from `names`: one counts as a design path, not as this plugin's file (TRDD-F3A04NRW point 2). */
  ran: Set<string>
  /** Its text reads $_, BASH_COMMAND or BASH_ARGV, which hold words of the commands before, a program's path included: then `ran` counts as `names`. */
  usesLast: boolean
  /** The soft links a command makes: a later part of it may write through one. */
  links: Array<{ at: string; to: string }>
  /** The shell files it sources or runs (TRDD-SIADVR8L point 6): the hook reads each as part of the command. */
  sources: Source[]
  /** The claude plugin commands that switch, remove or update a plugin or a marketplace (TRDD-SIADVR8L point 2). */
  claudePlugin: PluginChange[]
}

const reading = (by: Reading['by']): Reading => ({ by, writes: [], cli: undefined, unsure: false, session: false, starts: undefined, names: new Set(['.']), said: new Set(), ran: new Set(), usesLast: false, links: [], sources: [], claudePlugin: [] })

export const doesNothing = (read: Reading): boolean =>
  read.writes.length === 0 && read.cli === undefined && !read.unsure && !read.session && read.starts === undefined && read.sources.length === 0 && read.claudePlugin.length === 0

// ---- Reading a shell command: its words --------------------------------------------------------------------------

type Piece = { kind: 'text' | 'var' | 'run' | 'list'; text: string; quoted: boolean }
type Word = Piece[]
/** A here-document's operator and delimiter word; raw is the word as written, from which the shell takes the delimiter. */
type Redirect = { op: string; word: Word; body?: string; raw?: string }
/** run: an arithmetic command (( )), read as a command too, since dash reads it as two subshells. */
/** piped: its input comes from the command before; pipesOut: its output goes to the next one. */
type Step = { kind: 'command'; words: Word[]; redirects: Redirect[]; piped: boolean; pipesOut: boolean } | { kind: 'open' } | { kind: 'close' } | { kind: 'run'; text: string } | { kind: 'unclosed' }

// TRDD-BIZ604LV: what a bracket holds decides how its text is read, as the shell reads it. 'command' (a substitution, a
// subshell, ${ cmd; }): quotes, comments, here-documents, and (( )) and a[i]= as arithmetic. 'list' (the words of x=( )):
// quotes and comments, no here-document. 'plain' (arithmetic, ${...}, a subscript): quotes only, since there << is a
// shift and # no comment. 'quoted' (a ${...} in double quotes): as plain, but there bash reads ' as a quote and zsh as
// text, so the command is read both ways (readCommand). Reading << in arithmetic as a here-document, or a # that holds a
// quote as no comment, made the rest of the text unread, so a write after it was not seen.
type Inside = 'command' | 'list' | 'plain' | 'quoted'
/** How deep expansions inside expansions are told apart. Past it a bracket only counts, so that no text can make the reader
 * recurse without end; what is deeper is read again by walk, whose own MAX_DEPTH makes the command unsure. */
const MAX_NEST = 32
/** Which shell the reading at work follows where bash and zsh read a text apart, and whether the text has such a place.
 * Set only by readCommand, around one synchronous reading. */
let dialect: 'bash' | 'zsh' = 'bash'
let diverged = false
/**
 * TRDD-BIZ604LV: what one reading may look at, in characters, counted in every loop that scans the text. Some unclosed
 * shapes make the scanners read the same text again at each word (20,000 characters of them took 1.4 to 3.1 s): past
 * this a command is read as unsure, with every path it names, so that one naming a design folder is refused.
 */
const TOO_COSTLY = new Error('design-guard: the command is too costly to read')
let work = 0
let budget = Number.POSITIVE_INFINITY
const WORK_BASE = 2_000_000
const WORK_PER_CHARACTER = 200
const spend = (): void => {
  if (++work > budget) throw TOO_COSTLY
}

/**
 * TRDD-F3A04NRW point 1: what one reading keeps apart until the whole command is read (readAs): the paths of the
 * here-documents that a step only copied into a file, whether such a copy's target could not be read, how many writes the
 * copies made, whether the command runs an interpreter or a program whose name cannot be read, whether a step copied a
 * here-document at all, and the writes of the mkdir steps and whether one could not be read. Set only by readAs. cwd: the
 * folder the reading starts in, and defined: whether the command made a function, an alias or a hash entry, by which a
 * program's name may run something else; both for cleanAt.
 */
let docs = { names: new Set<string>(), unsure: false, code: false, copied: 0, doc: false, made: 0, madeUnsure: false, cwd: '.', defined: false }

/** Where the double quote opened before `from` closes; the end of the text when it never does. */
function quoteEnd(text: string, from: number, nest = 0): number {
  for (let at = from; at < text.length; at++) {
    spend()
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    if (text[at] === '\\') at++
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    else if (text[at] === '"') return at
    else at = expansionEnd(text, at, nest, true) ?? at
  }
  return text.length
}

/** Where the quote `quote` opened before `from` closes, a backslash escaping the next character; the end of the text when it never does. */
function escapedEnd(text: string, from: number, quote: string): number {
  for (let at = from; at < text.length; at++) {
    spend()
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    if (text[at] === '\\') at++
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    else if (text[at] === quote) return at
  }
  return text.length
}

/** Whether a single quote starts at `at`: '...', or $'...' with `at` on its $. */
// ubs:ignore -- compares characters of the shell text being parsed; nothing is authenticated.
const opensSingle = (text: string, at: number): boolean => text[at] === "'" || (text[at] === '$' && text[at + 1] === "'")

/**
 * Where the single quote that starts at `at` closes; -1 when it never does. TRDD-BIZ604LV: $'...' holds backslash escapes,
 * so \' does not end it; every scanner that skips quotes asks here, since one that read $'a\'b' as a plain quote opened a
 * second one at its end and took the rest of the command for quoted text. Inside double quotes $' is no such quote, and
 * the scanners never ask there: a double quote is skipped whole before.
 */
function singleEnd(text: string, at: number): number {
  // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
  if (text[at] === "'") return text.indexOf("'", at + 1)
  const end = escapedEnd(text, at + 2, "'")
  return end < text.length ? end : -1
}

/**
 * Where the arithmetic opened by (( before `from` ends: the first of its two closing brackets; -1 when its brackets do not
 * close as a pair, which bash reads as a subshell in a substitution ($((a) b) is $( (a) b)). Brackets only count here,
 * past quotes, and no expansion inside is followed, so nested arithmetic costs one pass and not one per level.
 */
function arithmeticEnd(text: string, from: number): number {
  let depth = 1
  for (let at = from; at < text.length; at++) {
    spend()
    const char = text[at]
    if (char === '\\') at++
    else if (opensSingle(text, at)) {
      at = singleEnd(text, at)
      if (at < 0) return -1
    } else if (char === '"' || char === '`') {
      at = escapedEnd(text, at + 1, char)
      if (at >= text.length) return -1
    } else if (char === '(') depth++
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    else if (char === ')' && --depth === 0) return text[at + 1] === ')' ? at : -1
  }
  return -1
}

/** Whether the ${ before `from` opens a function substitution of bash 5.3, ${ cmd; } or ${| cmd; }, which runs commands. */
const funsub = (text: string, from: number): boolean => /[ \t\n|]/.test(text[from] ?? '')

/** The last index of the expansion that starts at `at`: $(...), $((...)), ${...}, $[...] or a backquoted command; undefined for none. */
function expansionEnd(text: string, at: number, nest = 0, quoted = false): number | undefined {
  if (nest > MAX_NEST) return undefined
  // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
  if (text[at] === '`') return escapedEnd(text, at + 1, '`')
  // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
  if (text[at] !== '$') return undefined
  const next = text[at + 1]
  if (next === '(') {
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    const end = text[at + 2] === '(' ? arithmeticEnd(text, at + 3) : -1
    return end >= 0 ? end + 1 : closing(text, at + 2, '(', ')', 'command', nest + 1)
  }
  if (next === '{') return closing(text, at + 2, '{', '}', funsub(text, at + 2) ? 'command' : quoted ? 'quoted' : 'plain', nest + 1)
  if (next === '[') return closing(text, at + 2, '[', ']', 'plain', nest + 1)
  return undefined
}

/**
 * Where the subscript of an assignment word that starts at `at` closes (a[i]=x, a[i]+=x); undefined when none starts there.
 * Brackets only count, past quotes, as in arithmeticEnd: a scan that followed the expansions inside, tried at each word
 * that can be one, read the same text again at every level, and nested words then cost time that doubles per level.
 */
function subscriptEnd(text: string, at: number): number | undefined {
  const name = /[A-Za-z_]\w*\[/y
  name.lastIndex = at
  if (!name.test(text)) return undefined
  let depth = 1
  for (let end = name.lastIndex; end < text.length; end++) {
    spend()
    const char = text[end]
    if (char === '\\') end++
    else if (opensSingle(text, end)) {
      end = singleEnd(text, end)
      if (end < 0) return undefined
    } else if (char === '"' || char === '`') {
      end = escapedEnd(text, end + 1, char)
      if (end >= text.length) return undefined
    } else if (char === '[') depth++
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    else if (char === ']' && --depth === 0) return text[end + 1] === '=' || text.startsWith('+=', end + 1) ? end : undefined
  }
  return undefined
}

/** Whether the reserved word `word` stands at `at`, whole. */
const reserved = (text: string, at: number, word: string): boolean => text.startsWith(word, at) && !/[\w-]/.test(text[at + word.length] ?? '')

/** Whether `at` is where a command starts inside the bracket that opened before `from`: what can open a case. */
function commandAt(text: string, at: number, from: number): boolean {
  let prev = at - 1
  while (prev >= from && /[ \t]/.test(text[prev] ?? '')) prev--
  if (prev < from || /[;&|(\n{`]/.test(text[prev] ?? '')) return true
  return /(?:^|[\s;&|(])(?:do|then|else|elif|if|while|until|time|!)$/.test(text.slice(Math.max(from, prev - 6), prev + 1))
}

/** Where a case stands: its subject, a pattern (its own brackets counted, `fresh` before its first character) or a body. */
type Case = { state: 'subject' | 'pattern' | 'body'; depth: number; fresh: boolean }
/** A here-document whose operator was read and whose text starts after the end of its line: <<- strips tabs. */
type Doc = { strip: boolean; mark: string }

/**
 * Where the line after the texts of these here-documents starts, each in turn, from `from`; the end of the text when the
 * last never ends. A line ends one when it is its delimiter, spaces after it allowed (ending early reads more, never less).
 */
function bodiesEnd(text: string, from: number, docs: readonly Doc[]): number {
  let at = from
  for (const doc of docs) {
    while (at < text.length) {
      const end = text.indexOf('\n', at)
      const line = text.slice(at, end < 0 ? text.length : end)
      at = end < 0 ? text.length : end + 1
      if ((doc.strip ? line.replace(/^\t+/, '') : line).trimEnd() === doc.mark) break
    }
  }
  return at
}

/** Where the bracket opened before `from` closes, its text read as `inside` says; the end of the text when it never does. */
function closing(text: string, from: number, open: string, close: string, inside: Inside = 'command', nest = 0): number {
  let depth = 1
  // TRDD-BIZ604LV: the here-documents of a line, whose texts start after its end, in order; a line can open several.
  const docs: Doc[] = []
  const cases: Case[] = []
  for (let at = from; at < text.length; at++) {
    spend()
    const char = text[at]
    // A word starts here: where a comment, an arithmetic command or an assignment with a subscript can begin.
    const starts = at === from || /[\s;&|()]/.test(text[at - 1] ?? '')
    const top = cases[cases.length - 1]
    if (top?.state === 'pattern' && top.fresh && !/[\s(]/.test(char ?? '')) top.fresh = false
    if (char === '\\') at++
    else if (char === '\n' && docs.length > 0) {
      at = bodiesEnd(text, at + 1, docs) - 1
      docs.length = 0
    } else if (opensSingle(text, at)) {
      // In a double-quoted ${...} bash reads a quote and zsh reads text; readCommand reads the command both ways.
      if (inside === 'quoted') {
        diverged = true
        if (dialect === 'zsh') continue
      }
      const end = singleEnd(text, at)
      if (end < 0) return text.length
      at = end
    } else if (char === '"') at = quoteEnd(text, at + 1, nest)
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    else if (char === '$' || char === '`') at = expansionEnd(text, at, nest, inside === 'quoted') ?? at
    else if ((inside === 'command' || inside === 'list') && char === '#' && starts) {
      // Up to the end of the line, which is read next: it may start the texts of here-documents.
      const end = text.indexOf('\n', at)
      if (end < 0) return text.length
      at = end - 1
    } else if (inside === 'command' && starts && reserved(text, at, 'case') && commandAt(text, at, from)) {
      // TRDD-BIZ604LV: the ) that ends a case pattern is no bracket of the substitution; read as one, it ended the
      // substitution early, and the rest was read inside the bracket around it, where a quote in a comment took it all.
      cases.push({ state: 'subject', depth: 0, fresh: false })
      at += 3
    } else if (inside === 'command' && starts && cases[cases.length - 1]?.state === 'subject' && reserved(text, at, 'in')) {
      cases[cases.length - 1] = { state: 'pattern', depth: 0, fresh: true }
      at += 1
    } else if (inside === 'command' && starts && (cases[cases.length - 1]?.state ?? 'subject') !== 'subject' && reserved(text, at, 'esac')) {
      cases.pop()
      at += 3
    } else if (inside === 'command' && cases[cases.length - 1]?.state === 'pattern' && (char === '(' || char === ')')) {
      // A pattern may open with a ( of its own, and hold the brackets of a glob; the ) that closes neither ends it.
      const top = cases[cases.length - 1]!
      if (char === '(' && top.fresh) top.fresh = false
      else if (char === '(') top.depth++
      else if (top.depth > 0) top.depth--
      else top.state = 'body'
    } else if (inside === 'command' && cases[cases.length - 1]?.state === 'body' && char === ';' && /[;&|]/.test(text[at + 1] ?? '')) {
      // ;; ;& ;;& and zsh's ;| end a body: a pattern comes next.
      cases[cases.length - 1] = { state: 'pattern', depth: 0, fresh: true }
      at += text.startsWith(';;&', at) ? 2 : 1
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    } else if (inside === 'command' && starts && char === '(' && text[at + 1] === '(') {
      const end = arithmeticEnd(text, at + 2)
      if (end >= 0) at = end + 1
      else if (open === '(') depth++
    } else if (inside === 'command' && starts && /[A-Za-z_]/.test(char ?? '')) at = subscriptEnd(text, at) ?? at
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    else if (inside === 'command' && char === '<' && text[at + 1] === '<') {
      // A commit message is often written as a here-document inside a command substitution: its text holds any quote and
      // bracket. The delimiter is the word as written, quotes taken out (a $ in it stays).
      const doc = /<<(-?)[ \t]*((?:'[^']*'|"[^"]*"|\\[^]|[^\s;&|<>()'"\\])+)/y
      doc.lastIndex = at
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      const found = text[at + 2] === '<' ? null : doc.exec(text)
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      if (found === null) at += text[at + 2] === '<' ? 2 : 1
      else {
        docs.push({ strip: found[1] === '-', mark: found[2]!.replace(/'([^']*)'|"([^"]*)"|\\([^])/g, (_, a, b, c) => a ?? b ?? c) })
        at = doc.lastIndex - 1
      }
    } else if (char === open) depth++
    else if (char === close && --depth === 0) return at
  }
  return text.length
}

/**
 * TRDD-X4DZSZ2E: the commands of the process substitutions that stand as words of an array's text, <( ), >( ) and zsh's
 * =( ): bash and zsh run them. Quotes and comments are skipped, so a quoted one is no word.
 * TRDD-A1FYWD12: and those of an unquoted ${...} among them, or given as `expansion`: bash runs <( ) and >( ) anywhere in
 * it (${y:-<( )}, ${y#<( )}), and zsh runs =( ) at the start of the word after an operator (${y:-=( )}, ${y/a/=( )}).
 * There # is an operator, not a comment, and =( ) counts after any operator character: more than zsh runs (${y#=( )}),
 * never less. A ${...} is read here and not by runsIn: a draft that had runsIn ask here at each ${...} it entered found
 * the same commands again at each level of nesting, and the work doubled per level (4 s for 13 levels of ${y:-<( )}).
 */
function substitutionsIn(list: string, expansion = false, nest = 0): string[] {
  // As in runsIn: past MAX_NEST the whole text is given, read as a command, which reads more, never less.
  if (nest > MAX_NEST) return [list]
  const runs: string[] = []
  // The index of the last escaped character: one starts no word.
  let escaped = -2
  for (let at = 0; at < list.length; at++) {
    spend()
    const char = list[at]
    const starts = at === 0 || /[\s(]/.test(list[at - 1] ?? '')
    // TRDD-A1FYWD12: zsh starts a word of an array after ; too (x=(a;=( )) writes); & and | count as well, which reads more.
    const after = at - 1 !== escaped && (/[;&|]/.test(list[at - 1] ?? '') || (expansion && /[-+=?:#%/^]/.test(list[at - 1] ?? '')))
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    if (char === '\\') escaped = ++at
    else if (opensSingle(list, at)) {
      at = singleEnd(list, at)
      if (at < 0) break
    } else if (char === '"') at = quoteEnd(list, at + 1)
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    else if (char === '#' && starts && !expansion) {
      at = list.indexOf('\n', at)
      if (at < 0) break
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    } else if (char === '$' && list[at + 1] === '{' && !funsub(list, at + 2)) {
      const end = closing(list, at + 2, '{', '}', 'plain')
      runs.push(...substitutionsIn(list.slice(at + 2, end), true, nest + 1))
      at = end
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    } else if (list[at + 1] === '(' && (/[<>]/.test(char ?? '') || ((starts || after) && char === '='))) {
      // <( ) and >( ) count inside a word too (bash and zsh read a<( ) as a and a substitution), =( ) only at its start.
      const end = closing(list, at + 2, '(', ')')
      runs.push(list.slice(at + 2, end))
      at = end
    }
  }
  return runs
}

/**
 * The commands substituted inside a text that is not read word by word (a here-document, an expansion, an array's words).
 * An arithmetic expansion is given as its bracketed text, read as a subshell, as dash reads (( )): a reading that sees
 * more writes, never fewer. Past MAX_NEST the whole text is given, for the same reason.
 */
function runsIn(text: string, nest = 0): string[] {
  if (nest > MAX_NEST) return [text]
  const runs: string[] = []
  for (let at = 0; at < text.length; at++) {
    spend()
    const char = text[at]
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    if (char === '`') {
      const end = text.indexOf('`', at + 1)
      if (end < 0) break
      runs.push(text.slice(at + 1, end))
      at = end
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    } else if (char === '$') {
      const next = text[at + 1]
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      const arithmetic = next === '(' && text[at + 2] === '(' ? arithmeticEnd(text, at + 3) : -1
      if (arithmetic >= 0) {
        runs.push(text.slice(at + 2, arithmetic + 1))
        at = arithmetic + 1
      } else if (next === '(') {
        const end = closing(text, at + 2, '(', ')', 'command', nest + 1)
        runs.push(text.slice(at + 2, end))
        at = end
      } else if (next === '{' || next === '[') {
        const commands = next === '{' && funsub(text, at + 2)
        // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
        const end = closing(text, at + 2, next, next === '{' ? '}' : ']', commands ? 'command' : 'plain', nest + 1)
        const inner = text.slice(at + 2, end)
        runs.push(...(commands ? [inner.replace(/^\|/, '')] : runsIn(inner, nest + 1)))
        at = end
      }
    }
  }
  return runs
}

const ANSI: Readonly<Record<string, string>> = { n: '\n', t: '\t', r: '\r', a: '', b: '', e: '', f: '', v: '' }
const OPERATOR = /&>>|&>|<<<|<<-|<<|<>|<&|>>[|!]?|>[|!]|>&|<|>/y
/**
 * TRDD-X4DZSZ2E: zsh lets &> >& &>> >>& take ! or | (clobber), and has >>&, each one operator (zsh -n reads them). bash
 * reads &>! as &> and a file named !, which it writes where it stands, and the others as errors.
 */
const ZSH_OPERATOR = /&>>[|!]?|&>[|!]?|<<<|<<-|<<|<>|<&|>>&[|!]?|>>[|!]?|>&[|!]?|>[|!]|<|>/y
/** The redirection operator at `at` as the shell of the reading at work reads it; marks the text when bash and zsh differ. */
function operatorAt(text: string, at: number): string | undefined {
  OPERATOR.lastIndex = at
  ZSH_OPERATOR.lastIndex = at
  const [bash, zsh] = [OPERATOR.exec(text)?.[0], ZSH_OPERATOR.exec(text)?.[0]]
  if (bash !== zsh) diverged = true
  return dialect === 'zsh' ? zsh : bash
}

/** The simple commands of a shell text, in order, each as its words, with the subshells they stand in. */
function stepsOf(text: string): Step[] {
  const steps: Step[] = []
  // One object, not variables: the closures below change them, and the compiler narrows only what they cannot reach.
  // start: where the word being read began, so that a here-document's delimiter is taken from the word as written.
  const now = { words: [] as Word[], redirects: [] as Redirect[], word: undefined as Word | undefined, into: undefined as Redirect | undefined, bodies: [] as Redirect[], piped: false, start: 0 }
  // Between [[ and ]], < and > compare.
  // ubs:ignore -- compares shell word text with a glob token; nothing is authenticated.
  const inTest = (): boolean => now.words.some((word) => word[0]?.text === CLASS + CLASS) && !now.words.some((word) => word[0]?.text === ']]')
  let at = 0
  const add = (kind: Piece['kind'], piece: string, quoted: boolean): void => {
    if (now.word === undefined) now.start = at
    const word = (now.word ??= [])
    const last = word[word.length - 1]
    if (kind === 'text' && last?.kind === 'text' && last.quoted === quoted) last.text += piece
    else word.push({ kind, text: piece, quoted })
  }
  const endWord = (): void => {
    if (now.word === undefined) return
    if (now.into === undefined) now.words.push(now.word)
    else {
      now.into.word = now.word
      now.into.raw = text.slice(now.start, at)
    }
    now.into = undefined
    now.word = undefined
  }
  const endCommand = (piped = false): void => {
    endWord()
    now.into = undefined
    // pipesOut: its output goes on to the next command (TRDD-F3A04NRW point 1, copiesDoc).
    if (now.words.length > 0 || now.redirects.length > 0) steps.push({ kind: 'command', words: now.words, redirects: now.redirects, piped: now.piped, pipesOut: piped })
    now.words = []
    now.redirects = []
    now.piped = piped
  }
  // TRDD-BIZ604LV: a quote or bracket that never closes is a syntax error to bash and zsh, and what the reader then takes
  // for its text may hold a write that a reading which closed it elsewhere saw: such a command is unsure.
  let unclosedSeen = false
  const unclosed = (): void => {
    if (unclosedSeen) return
    unclosedSeen = true
    steps.push({ kind: 'unclosed' })
  }
  /** The last index of a bracket whose end `closing` gave, marked unclosed when it ran to the end of the text. */
  const ended = (end: number): number => {
    if (end >= text.length) unclosed()
    return end
  }
  const dollar = (quoted: boolean): void => {
    const next = text[at + 1] ?? ''
    // TRDD-BIZ604LV: $(( is arithmetic only when its brackets close as a pair; else it is $( (...) ), a substitution.
    const arithmetic = text.startsWith('$((', at) ? arithmeticEnd(text, at + 3) : -1
    if (arithmetic >= 0) {
      for (const run of runsIn(text.slice(at + 3, arithmetic))) add('run', run, quoted)
      add('var', '', quoted)
      at = arithmetic + 2
    } else if (next === '(') {
      const end = ended(closing(text, at + 2, '(', ')'))
      add('run', text.slice(at + 2, end), quoted)
      at = end + 1
    } else if (next === '{' && funsub(text, at + 2)) {
      // ${ cmd; } and ${| cmd; } of bash 5.3 run their commands.
      const end = ended(closing(text, at + 2, '{', '}'))
      add('run', text.slice(at + 2, end).replace(/^\|/, ''), quoted)
      add('var', '', quoted)
      at = end + 1
    } else if (next === '[') {
      // $[ ] is arithmetic in bash and zsh.
      const end = ended(closing(text, at + 2, '[', ']', 'plain'))
      for (const run of runsIn(text.slice(at + 2, end))) add('run', run, quoted)
      add('var', '', quoted)
      at = end + 1
    } else if (next === '{') {
      const end = ended(closing(text, at + 2, '{', '}', quoted ? 'quoted' : 'plain'))
      const inner = text.slice(at + 2, end)
      // TRDD-A1FYWD12: bash runs a <( ) or >( ) of the value of a ${...}, and zsh a =( ) after its operator (bash 5.3 and zsh
      // wrote the file with echo ${y:-<( )} and echo ${y:-=( )}). In double quotes neither shell runs one.
      for (const run of [...runsIn(inner), ...(quoted ? [] : substitutionsIn(inner, true))]) add('run', run, quoted)
      add('var', /^(\w+)(?::?[-=?][^]*)?$/.exec(inner)?.[1] ?? '', quoted)
      at = end + 1
    } else if (next === "'" && !quoted) {
      let end = at + 2
      let value = ''
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      for (; end < text.length && text[end] !== "'"; end++) {
        const coded = /\\(?:x([0-9A-Fa-f]{1,2})|u([0-9A-Fa-f]{1,4})|([0-7]{1,3})|([^]))/y
        coded.lastIndex = end
        // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
        const found = text[end] === '\\' ? coded.exec(text) : null
        if (found === null) value += text[end]
        else {
          const hex = found[1] ?? found[2]
          value += hex !== undefined ? String.fromCharCode(parseInt(hex, 16)) : found[3] !== undefined ? String.fromCharCode(parseInt(found[3], 8)) : (ANSI[found[4] ?? ''] ?? found[4] ?? '')
          end = coded.lastIndex - 1
        }
      }
      if (end >= text.length) unclosed()
      add('text', unmarked(value), true)
      at = end + 1
    } else if (next === '"' && !quoted) at += 1
    else {
      const name = /[A-Za-z_]\w*/y
      name.lastIndex = at + 1
      const found = name.exec(text)?.[0]
      if (found !== undefined) add('var', found, quoted)
      else if (/[0-9@*#?$!-]/.test(next)) add('var', '', quoted)
      else add('text', '$', quoted)
      at += found !== undefined ? found.length + 1 : /[0-9@*#?$!-]/.test(next) ? 2 : 1
    }
  }
  const backtick = (quoted: boolean): void => {
    let end = at + 1
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    while (end < text.length && text[end] !== '`') end += text[end] === '\\' ? 2 : 1
    if (end >= text.length) unclosed()
    add('run', text.slice(at + 1, end).replace(/\\([\\`$])/g, '$1'), quoted)
    at = end + 1
  }
  const bodiesHere = (): void => {
    for (const doc of now.bodies) {
      // TRDD-BIZ604LV: the shell ends a here-document at the delimiter as written, quotes taken out (a $ in it stays), and
      // a line ending in CR LF ends one whose delimiter does. Each spelling that can be meant ends it, and so does a line
      // with spaces after it: ending the text too early reads more of the command, never less, even where that refuses a
      // harmless command whose here-document holds such a line.
      const marks = new Set([doc.word.map((piece) => piece.text).join(''), (doc.raw ?? '').replace(/\\(.)|['"]/gs, '$1')])
      const lines: string[] = []
      while (at < text.length) {
        const end = text.indexOf('\n', at)
        const line = text.slice(at, end < 0 ? text.length : end)
        at = end < 0 ? text.length : end + 1
        if (marks.has((doc.op === '<<-' ? line.replace(/^\t+/, '') : line).trimEnd())) break
        lines.push(line)
      }
      doc.body = lines.join('\n')
    }
    now.bodies = []
  }
  while (at < text.length) {
    spend()
    const char = text[at]!
    if (char === '\\') {
      const next = text[at + 1] ?? ''
      if (next !== '\n') add('text', next, true)
      at += 2
    } else if (char === "'") {
      const end = text.indexOf("'", at + 1)
      if (end < 0) unclosed()
      add('text', text.slice(at + 1, end < 0 ? text.length : end), true)
      at = end < 0 ? text.length : end + 1
    } else if (char === '"') {
      add('text', '', true)
      at += 1
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      while (at < text.length && text[at] !== '"') {
        // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
        if (text[at] === '\\') {
          const next = text[at + 1] ?? ''
          if (next !== '\n') add('text', '"\\$`'.includes(next) ? next : `\\${next}`, true)
          at += 2
        // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
        } else if (text[at] === '$') dollar(true)
        // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
        else if (text[at] === '`') backtick(true)
        else add('text', text[at++]!, true)
      }
      if (at >= text.length) unclosed()
      at += 1
    } else if (char === '$') dollar(false)
    else if (char === '`') backtick(false)
    else if (char === '#' && now.word === undefined) {
      const end = text.indexOf('\n', at)
      at = end < 0 ? text.length : end
    } else if (char === '\n') {
      endCommand()
      at += 1
      bodiesHere()
    } else if (char === ' ' || char === '\t' || char === '\r') {
      endWord()
      at += 1
    } else if ((char === '<' || char === '>') && inTest()) {
      add('text', char, false)
      at += 1
    // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
    } else if (char === '<' || char === '>' || (char === '&' && text[at + 1] === '>')) {
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      if (char !== '&' && text[at + 1] === '(') {
        const end = ended(closing(text, at + 2, '(', ')'))
        add('run', text.slice(at + 2, end), false)
        at = end + 1
        continue
      }
      // A number written against the operator is a descriptor, not a word.
      if (now.word?.every((piece) => piece.kind === 'text' && !piece.quoted && /^\d+$/.test(piece.text)) === true) now.word = undefined
      endWord()
      // TRDD-X4DZSZ2E: where the operators of the two shells differ, readCommand reads the command as each shell reads it.
      const op = operatorAt(text, at) ?? char
      at += op.length
      if ((op === '>&' || op === '<&') && /[0-9-]/.test(text[at] ?? '')) {
        while (/[0-9-]/.test(text[at] ?? '')) at += 1
        continue
      }
      now.into = { op, word: [] }
      now.redirects.push(now.into)
      if (op === '<<' || op === '<<-') now.bodies.push(now.into)
    } else if (char === ';' || char === '&' || char === '|') {
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      const twice = text[at + 1] === char
      endCommand(char === '|' && !twice)
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      at += twice || (char === '|' && text[at + 1] === '&') ? 2 : 1
    } else if (char === '(') {
      const last = now.word?.[now.word.length - 1]
      // TRDD-X4DZSZ2E: a word that starts with =( is zsh's process substitution through a file: its commands run, as in <( ),
      // and so is the value of an assignment x==( ), x+==( ), x[1]==( ). A bare ==( is no assignment (zsh runs nothing).
      // TRDD-A1FYWD12: zsh starts a word after the bracket that closes an array too: x=(a)=( ) wrote the file.
      const assigned = last?.kind === 'text' && !last.quoted && /^[A-Za-z_]\w*(?:\[.*\])?\+?==$/.test(last.text)
      // ubs:ignore -- compares a kind tag of a word piece, not a secret; nothing is authenticated.
      const wordStart = now.word?.length === 1 || now.word?.[now.word.length - 2]?.kind === 'list'
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      if (last?.kind === 'text' && !last.quoted && ((wordStart && last.text === '=') || assigned)) {
        const end = ended(closing(text, at + 1, '(', ')'))
        add('run', text.slice(at + 1, end), false)
        at = end + 1
        continue
      }
      if (last?.kind === 'text' && !last.quoted && last.text.endsWith('=')) {
        // An array: x=(a b). Its words are named, and what it stands for is not read. A comment may stand in it, a
        // here-document may not (TRDD-BIZ604LV). The substitutions among its words run (TRDD-X4DZSZ2E).
        const end = ended(closing(text, at + 1, '(', ')', 'list'))
        for (const run of [...runsIn(text.slice(at + 1, end)), ...substitutionsIn(text.slice(at + 1, end))]) add('run', run, false)
        add('list', text.slice(at + 1, end), false)
        at = end + 1
        continue
      }
      // TRDD-BIZ604LV: (( )) whose brackets close as a pair is arithmetic in bash and zsh, where << is a shift; dash reads
      // it as two subshells. It is read as a command of its own, so that both readings are seen.
      // ubs:ignore -- compares one character of the shell text being parsed; nothing is authenticated.
      const arithmetic = now.word === undefined && text[at + 1] === '(' ? arithmeticEnd(text, at + 2) : -1
      if (arithmetic >= 0) {
        endCommand()
        steps.push({ kind: 'run', text: text.slice(at + 2, arithmetic) })
        at = arithmetic + 2
        continue
      }
      endCommand()
      steps.push({ kind: 'open' })
      at += 1
    } else if (char === ')') {
      endCommand()
      steps.push({ kind: 'close' })
      at += 1
    } else if (now.word === undefined && subscriptEnd(text, at) !== undefined) {
      // TRDD-BIZ604LV: the subscript of an assignment word, a[i]=x, is arithmetic in bash. It is read as a subscript
      // wherever the word stands: where bash reads a here-document instead, this reads more of the command, never less.
      const end = subscriptEnd(text, at)!
      for (const run of runsIn(text.slice(text.indexOf('[', at) + 1, end))) add('run', run, false)
      add('text', text.slice(at, end + 1), false)
      at = end + 1
    } else {
      add('text', char === '*' ? STAR : char === '?' ? QUERY : char === '[' ? CLASS : char === '{' ? BRACE : char === '}' ? UNBRACE : char === ',' ? COMMA : char, false)
      at += 1
    }
  }
  endCommand()
  return steps
}

// ---- Reading a shell command: what its words stand for -----------------------------------------------------------

/**
 * Where a command stands: its working folder ('.' is the session's), the variables the command itself has set, and those
 * of them it set from what is not its own text (ownPiece). ANY among them: a name that could not be read was set
 * (export with a name read from a file by a substitution, read "$N"), which may be any variable.
 */
type Scope = { cwd: string; vars: Map<string, readonly string[]>; foreign: Set<string> }
const copyOf = (scope: Scope): Scope => ({ cwd: scope.cwd, vars: new Map(scope.vars), foreign: new Set(scope.foreign) })
const ANY = '*'

/** The most values one word may stand for (a for loop, a brace list); past it, the word cannot be read. */
const MANY = 64
const MAX_DEPTH = 12

/**
 * TRDD-F3A04NRW: the command sets a variable. WHY every value it is given is kept, not only the last one: a value set in
 * one branch of an if, or after && or ||, may be the one in force, and a reading in order kept the last one alone (if ...;
 * then F=design/tasks/x.md; else F=/tmp/x.md; fi; cat > "$F" passed). own: the value is the command's own text
 * (ownPiece); a variable once set from anything else never counts as the command's own again.
 */
function assign(scope: Scope, name: string, values: readonly string[], own: boolean): void {
  if (name.includes(OPEN)) {
    scope.foreign.add(ANY)
    return
  }
  const all = [...new Set([...(scope.vars.get(name) ?? []), ...values])]
  scope.vars.set(name, all.length > MANY ? [OPEN] : all)
  if (!own || all.length > MANY) scope.foreign.add(name)
}

const unbraced = (value: string): string => value.replaceAll(BRACE, '{').replaceAll(UNBRACE, '}').replaceAll(COMMA, ',')
const BRACES = new RegExp(`${BRACE}([^${BRACE}${UNBRACE}]*${COMMA}[^${BRACE}${UNBRACE}]*)${UNBRACE}`)

function bracedValues(value: string): string[] {
  let values = [value]
  for (;;) {
    const at = values.findIndex((each) => BRACES.test(each))
    if (at < 0) return values.map(unbraced)
    const found = BRACES.exec(values[at]!)!
    const each = found[1]!.split(COMMA).map((part) => values[at]!.slice(0, found.index) + part + values[at]!.slice(found.index + found[0].length))
    values = [...values.slice(0, at), ...each, ...values.slice(at + 1)]
    if (values.length > MANY) return [OPEN]
  }
}

function outputOf(command: string, scope: Scope): string {
  const text = command.trim()
  if (/^pwd(?:\s+-[LP])?$/.test(text)) return scope.cwd
  if (/^mktemp\b[^/]*$/.test(text)) return '/tmp/mktemp'
  if (/^git\s+rev-parse\s+--show-toplevel(?:\s+2>\/dev\/null)?$/.test(text)) return ROOT
  return OPEN
}

/** A part of a value that stands for what cannot be read, which may hold a slash: a variable, an output, the project root. */
const UNREAD = new RegExp(`[${OPEN}${ROOT}]`)

/**
 * TRDD-F3A04NRW: what `dirname WORD` prints for each value of the word: the value without its last part, as the text of
 * the command gives it (dirname "$F" after F="$OUT/own.md" stands for "$OUT"). undefined for any other command, when a
 * last part cannot be read (it may hold a slash), and for a word with a substitution in it: WHY, a dirname in a dirname
 * read each level again for every level around it, and 200 levels took seconds to read.
 */
function dirnameOf(command: string, scope: Scope): { word: Word; values: string[] } | undefined {
  if (!/^\s*dirname\s/.test(command)) return undefined
  const steps = stepsOf(command)
  const step = steps[0]
  if (steps.length !== 1 || step?.kind !== 'command' || step.redirects.length > 0 || step.words.length !== 2 || plainText(step.words[0]) !== 'dirname') return undefined
  const word = step.words[1]!
  if (word.some((piece) => piece.kind !== 'text' && piece.kind !== 'var')) return undefined
  const values: string[] = []
  for (const value of valuesOf(word, scope, false)) {
    const trimmed = value.replace(/\/+$/, '')
    const slash = trimmed.lastIndexOf('/')
    if (UNREAD.test(trimmed.slice(slash + 1))) return undefined
    values.push(value === '' || (slash < 0 && trimmed !== '') ? '.' : trimmed === '' ? '/' : trimmed.slice(0, slash).replace(/\/+$/, '') || '/')
  }
  return { word, values }
}

/** What a command substitution stands for: dirname of a value that can be read is read (dirnameOf), else as outputOf. */
const outputsOf = (command: string, scope: Scope): string[] => dirnameOf(command, scope)?.values ?? [outputOf(command, scope)]

/** What a word stands for: one value, or several (a for loop's variable, a brace list). An assignment splits no words. */
function valuesOf(word: Word, scope: Scope, split = true): string[] {
  let values = ['']
  for (const piece of word) {
    let parts: readonly string[]
    if (piece.kind === 'text') parts = [piece.text]
    else if (piece.kind === 'run') parts = outputsOf(piece.text, scope)
    // ubs:ignore -- compares a shell variable name or a kind tag, not a secret; nothing is authenticated.
    else parts = (piece.kind === 'var' ? scope.vars.get(piece.text) : undefined) ?? (piece.text === 'PWD' ? [scope.cwd] : [OPEN])
    if (split && piece.kind !== 'text' && !piece.quoted) parts = parts.map((part) => part.replace(/\s+/g, SPLIT))
    values = values.length * parts.length > MANY ? [OPEN] : values.flatMap((value) => parts.map((part) => value + part))
  }
  const keepsEmpty = !split || word.some((piece) => piece.quoted)
  return values.flatMap(bracedValues).flatMap((value) => value.split(SPLIT)).filter((value) => keepsEmpty || value !== '')
}

const joined = (cwd: string, path: string): string => (/^(?:\/|~(?:\/|$)|[A-Za-z]:[\\/])/.test(path) || path.startsWith(OPEN) || path.startsWith(ROOT) ? path : `${cwd}/${path}`)
/** Where a shell file a command sources or runs is: as joined, without the ./ in front of a path given as ./run.sh. */
const sourceAt = (cwd: string, path: string): string => joined(cwd, path.replace(/^(?:\.\/)+(?=.)/, ''))

/** Every spelling in a text that may be a path: what names a design folder in code or in a prompt. */
function pathsIn(text: string): string[] {
  const found: string[] = []
  for (const token of text.split(/[\s'"`()<>|;&,=[\]{}]+/)) {
    // TRDD-F3A04NRW point 6: the dots, colons and marks that end a sentence are cut by a loop. /[.:!?]+$/ tried every start
    // of a long run of them and failed at the letter after it: 20,000 dots then a letter took 6 s.
    let end = token.length
    while (end > 0 && '.:!?'.includes(token[end - 1]!)) end--
    const path = token.slice(0, end)
    if (path.length > 0 && path.length < 1024 && (/design/i.test(path) || /^(?:~?\/|\.{1,2}\/)/.test(path))) found.push(path)
  }
  return found
}

const HIDDEN = new RegExp(`[$${OPEN}][^]*?/(design(?:/[^]*)?)$`, 'i')
/** The paths a text names, as the command's folder joins them. One that reaches design/ through a part that cannot be read is also tried at the root. */
function namesIn(scope: Scope, text: string): string[] {
  const found: string[] = []
  for (const path of pathsIn(text)) {
    found.push(joined(scope.cwd, path))
    const hidden = HIDDEN.exec(path)?.[1]
    if (hidden !== undefined) found.push(`${ROOT}/${hidden}`)
  }
  return found
}

/**
 * Keeps the paths a text names, by the role of the text (rolesOf, TRDD-F3A04NRW points 2 and 7): a program the command
 * runs goes to `ran`; what is only said is kept in `said` too, unless the command also names it otherwise.
 */
function named(read: Reading, scope: Scope, text: string, role: Role = 'named'): void {
  for (const name of namesIn(scope, text)) {
    if (role === 'ran') read.ran.add(name)
    else if (role === 'said') {
      if (!read.names.has(name)) read.said.add(name)
      read.names.add(name)
    } else {
      read.said.delete(name)
      read.names.add(name)
    }
  }
}

/** The folder in front of the first part that cannot be read; undefined when nothing readable stands in front of it. */
export function knownFolder(path: string): string | undefined {
  const at = path.indexOf(OPEN)
  if (at < 0) return path
  const slash = path.lastIndexOf('/', at)
  return slash < 0 || at === 0 ? undefined : path.slice(0, Math.max(slash, 1))
}

function wrote(read: Reading, scope: Scope, path: string, tree = false, repo = false): void {
  if (path === '' || path === '-' || /^\/(?:dev|proc)\//.test(path)) return
  const full = joined(scope.cwd, path)
  if (knownFolder(full) === undefined) read.unsure = true
  named(read, scope, full)
  read.writes.push({ path: full, tree, repo })
  // Through a link this same command made, which is not on the disk yet when the call is checked.
  for (const { at, to } of read.links) {
    const [link, written] = [folded(`/${at}`), folded(`/${full}`)]
    if (written !== link && within(written, link)) read.writes.push({ path: `${to}${written.slice(link.length)}`, tree, repo })
  }
}

// ---- Reading a shell command: what its programs write ------------------------------------------------------------

/** input: the file a < hands the program, which a shell reads its commands from (TRDD-F3A04NRW point 4). */
type From = { stdin: string | undefined; input?: string | undefined; piped: boolean; listed: boolean; depth: number }
const set = (names: string): ReadonlySet<string> => new Set(names.split(' '))
/** A Map, never an object looked up by a program's name: a program called constructor would find Object's. */
const table = <T>(rows: Record<string, T>): ReadonlyMap<string, T> => new Map(Object.entries(rows))

const RESERVED = set('if then elif else while until do ! { } time coproc fi done esac')
/** TRDD-F3A04NRW: the special builtins of POSIX, after which sh and bash --posix keep the assignments in front of them (F set to a value read from a file by a substitution, then :). */
const SPECIAL = set(': . eval exec export readonly set shift times trap unset return break continue exit')
// TRDD-X4DZSZ2E: zsh's &>! &>| >&! >&| &>>! &>>| >>& >>&! >>&| write too (zsh -n reads each).
const WRITING_OPS = set('> >> >| >! >>| >>! &> &>> >& <> &>! &>| >&! >&| &>>! &>>| >>& >>&! >>&|')
const SHELLS = set('sh bash zsh dash ksh fish')
const INTERPRETERS = set('python pypy node nodejs bun deno tsx ts-node ruby perl php lua osascript rscript swift awk gawk mawk nawk')
/** Writes every path given to it. */
const ALL = set('rm unlink shred srm rmdir trash trash-put safe-rm mkdir touch mkfifo mktemp truncate chmod chown chgrp chflags sponge ed ex vi vim nvim nano emacs dos2unix unix2dos gzip gunzip bzip2 bunzip2 xz unxz tee black')
const TREES = set('rm srm trash trash-put safe-rm shred')
/** Writes the last path given to it. */
const COPIES = set('cp mv ln install ditto rsync')
/** Reads; its -o is no output file. */
const READERS = set('grep egrep fgrep rg ag ack cat bat head tail less more wc diff cmp ls ps pgrep lsof stat file echo printf tldr jgrep jq ssh mount column find test [ [[')
/** Runs the program named after its own options; the value is which of its options take a word. */
const WRAPPERS = table({
  sudo: '-u -g -p -C -h -U', doas: '-u -C', env: '-u -C', command: '', builtin: '', exec: '-a', nohup: '', time: '', nice: '-n', ionice: '-c -n', stdbuf: '-o -e -i',
  timeout: '-s -k', gtimeout: '-s -k', caffeinate: '-t -w', setsid: '', noglob: '', nocorrect: '', arch: '', xargs: '-I -n -P -L -s -d -E -a -J -R', parallel: '-j -a', npx: '-p --package',
  bunx: '', uvx: '--from --with', uv: '--with --python -p', npm: '', pnpm: '', yarn: '', poetry: '', pipenv: '', flock: '-w', rtk: '', su: '', watch: '-n', script: '', chronic: '',
})
const RUN_EXEC = /^(?:exec|x)$/
const RUN_EXEC_DLX = /^(?:exec|dlx)$/
/** The words of a wrapper that come before the program: timeout's duration, flock's file, the run of `uv run`. */
const WRAPPER_WORDS = table({
  timeout: /^[\d.]+[smhd]?$/, gtimeout: /^[\d.]+[smhd]?$/, flock: /^/, uv: /^run$/, npm: RUN_EXEC, pnpm: RUN_EXEC_DLX, yarn: RUN_EXEC_DLX, poetry: /^run$/, pipenv: /^run$/,
})
/** Types text into a terminal, so a slash command in its arguments would run as a person's. */
const TYPISTS = set('tmux screen osascript expect kitty wezterm zellij cliclick claude')
const RSYNC_FLAGS = '-e -f --exclude --include --filter --rsh'
const TAKES_WORD = table({ touch: '-r -d -t -A', truncate: '-s -r', mkdir: '-m', mktemp: '-p -t', install: '-m -o -g -S', cp: '-S', rsync: RSYNC_FLAGS, emacs: '-f -l' })
const FASTEDIT_WORDS = '--snippet --insert-after --insert-before --replace-literal --occurrence --lines --after --replace --indent --backend --model-path --api-base --api-model --edits --content --content-file --out --by --rows --level --only -o --file-edits'
/** A program or script whose own name says it changes files: what it is given counts as written. */
const WRITE_NAME = /(?:^|[-_.])(?:delete|remove|write|edit|move|rename|replace|fix|format|update|create|append|patch|sync|sanitize)(?:[-_.]|$)/
/** A call in inline code that writes a file, or runs a command that may. */
const WRITE_CALL =
  /\bopen\s*\([^\n]*,\s*(?:mode\s*=\s*)?['"](?:[rbt+]*[wax][rbt+]*|r[bt]*\+[bt]*)['"]|\.open\s*\(\s*['"][rbt+]*[wax][rbt+]*['"]|\bopen\b[^;\n]*['"]\s*\+?>|\bwrite\w*\s*\(|\bappend(?:File|_text|_bytes)\w*\s*\(|\b(?:mkdir|makedirs|rmdir|rmtree|rmSync|rename|truncate|touch|symlink|copyfile|copyFile|copytree|copy2|unlink|chmod)\w*\s*\(|\b(?:unlink|rename)\s+['"$]|\b(?:os|fs|fsp|promises)\.(?:remove|replace|link|rm|cp)\w*\s*\(|shutil\.|createWriteStream|(?:Deno|Bun|File|IO)\.(?:write|delete|rename|remove)|FileUtils|file_put_contents|fopen\s*\([^)]*,\s*['"][rb]*[wax+]|subprocess|os\.system|child_process|execSync|spawnSync|popen|\bsystem\s*[("'$@]|do shell script/
const AWK_WRITE = /\bprintf?\b[^;}\n]*>|\|\s*"|\bsystem\s*\(/

const programName = (word: string): string => {
  const base = unmarked(word.slice(Math.max(word.lastIndexOf('/'), word.lastIndexOf('\\')) + 1)).toLowerCase().replace(/\.(?:exe|cmd)$/, '')
  return /^g(?:cp|mv|rm|ln|sed|tee|touch|mkdir|rmdir|truncate|install|chmod|chown|dd|mktemp|find|xargs|sort|shred|unlink)$/.test(base) ? base.slice(1) : /^(?:python|pypy)[\d.]*$/.test(base) ? base.replace(/[\d.]+$/, '') : base
}

/** The words of a command that are no option and no option's value. */
function operands(args: readonly string[], takesWord = ''): string[] {
  const valued = set(takesWord)
  const found: string[] = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!
    if (arg === '--') return [...found, ...args.slice(i + 1)]
    if (valued.has(arg)) i++
    else if (!arg.startsWith('-') || arg === '-') found.push(arg)
  }
  return found
}

/** The values of these options: `--out x`, `--out=x`. */
function optionValues(args: readonly string[], names: RegExp): string[] {
  return args.flatMap((arg, i) => {
    const eq = arg.startsWith('--') ? arg.indexOf('=') : -1
    if (!names.test(eq < 0 ? arg : arg.slice(0, eq))) return []
    const value = eq < 0 ? args[i + 1] : arg.slice(eq + 1)
    return value === undefined ? [] : [value]
  })
}

const flagged = (args: readonly string[], pattern: RegExp): boolean => {
  const end = args.indexOf('--')
  return (end < 0 ? args : args.slice(0, end)).some((arg) => pattern.test(arg))
}

// The CLIs bind their verb to the first positional left once these options and their values are taken out, wherever they
// stand (src/scripts/trddgrep.mjs, src/lib/pillar/cli.ts).
const PILLAR_WORDS = '--path --design-dir --limit --column --min-severity --rule --scope --meta --at-line --expect --replace'
const PILLAR_VERBS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['trddgrep', set('edit new move set append check-box archive fix')],
  ['prrdgrep', set('edit add set promote demote init')],
  ['specgrep', set('edit add set promote demote init')],
])
const SCRIPT_EXTENSIONS = ['mjs', 'cjs', 'js', 'sh', 'ps1']
const pillarName = (word: string): string => programName(word).replace(new RegExp(`\\.(?:${SCRIPT_EXTENSIONS.join('|')})$`), '')

/**
 * The write verb of a pillar CLI call, or undefined for a read. A verb with nothing after it is not one (the CLI only
 * prints its usage, so `trddgrep edit` searches nothing and changes nothing), but for fix and init, which need no more.
 * `more`: xargs adds words that are not seen.
 */
export function pillarWrite(tool: string, args: readonly string[], more = false): string | undefined {
  const [verb, ...rest] = operands(args, PILLAR_WORDS)
  const flags = args.filter((arg) => arg.startsWith('-') && arg !== '--').map((arg) => arg.split('=')[0]!)
  if (verb === undefined) return more ? `${tool} (its verb cannot be read)` : undefined
  // A verb that cannot be read counts as a write also alone (TRDD-SIADVR8L point 6): "$@" of a shell function is one word
  // that stands for many, and fix and init need nothing after them. A search by a word in a variable is refused with it.
  if (verb.includes(OPEN)) return `${tool} (its verb cannot be read)`
  if (tool === 'trddgrep' && verb === 'index-verify') return flags.includes('--repair') || more ? 'trddgrep index-verify --repair' : undefined
  if (PILLAR_VERBS.get(tool)?.has(verb) !== true) return undefined
  if (/^(?:--help|-h)$/.test(args[args.indexOf(verb) + 1] ?? '') || (verb === 'fix' && flags.includes('--dry-run'))) return undefined
  const told = more || rest.length > 0 || flags.some((flag) => flag !== '--design-dir')
  return told || verb === 'fix' || verb === 'init' ? `${tool} ${verb}` : undefined
}

function copies(read: Reading, scope: Scope, name: string, args: readonly string[]): void {
  const into = optionValues(args, /^(?:-t|--target-directory)$/)[0]
  const paths = operands(args, `-t --target-directory ${TAKES_WORD.get(name) ?? ''}`)
  if (name === 'install' && flagged(args, /^(?:-d|--directory)$/)) {
    for (const path of paths) wrote(read, scope, path)
    return
  }
  const lastOf = (path: string): string => path.replace(/\/+$/, '').split('/').pop() ?? ''
  const soft = name === 'ln' && flagged(args, /^(?:-\w*s|--symbolic)/)
  if (into === undefined && paths.length < 2) {
    if (name !== 'ln' || paths[0] === undefined) return
    wrote(read, scope, lastOf(paths[0]))
    if (soft) read.links.push({ at: joined(scope.cwd, lastOf(paths[0])), to: joined(scope.cwd, paths[0]) })
    return
  }
  const to = into ?? paths[paths.length - 1]!
  const sources = into === undefined ? paths.slice(0, -1) : paths
  if (!/^[\w.@-]+:/.test(to)) {
    wrote(read, scope, to, name === 'rsync' && flagged(args, /^--delete/))
    for (const source of sources) {
      // Into a folder each source lands under its own name: cp -r /other/design . writes ./design.
      const landings = [to.replace(/\/+$/, ''), `${to}/${lastOf(source)}`]
      wrote(read, scope, landings[1]!)
      // design_dev made into design (mv design_dev design) brings its folders along, where no design/ stands yet to look at.
      if (/(?:^|\/)design_dev(?:\/|$)/i.test(source)) for (const at of landings) if (/(?:^|\/)design$/i.test(at)) wrote(read, scope, `${at}/tasks`)
      // A soft link's own path counts from the folder the link stands in.
      if (soft) for (const at of landings) read.links.push({ at: joined(scope.cwd, at), to: joined(`${joined(scope.cwd, at)}/..`, source) })
    }
  }
  // A move empties its source; a hard link gives a file of the corpus a second name a later write would go through.
  const moved = name === 'mv' || (name === 'rsync' && flagged(args, /^--remove-source-files$/))
  const linked = (name === 'ln' && !soft) || (name === 'cp' && flagged(args, /^(?:-\w*l|--link$)/))
  if (moved || linked) for (const source of sources) wrote(read, scope, source, moved)
}

function git(read: Reading, outer: Scope, args: readonly string[]): void {
  const scope = copyOf(outer)
  let i = 0
  for (; (args[i] ?? '').startsWith('-'); i++) {
    if (args[i] === '-C') scope.cwd = joined(scope.cwd, args[i + 1] ?? '')
    if (/^(?:-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[i]!)) i++
  }
  const verb = args[i] ?? ''
  const rest = args.slice(i + 1)
  const split = rest.indexOf('--')
  const after = split < 0 ? [] : rest.slice(split + 1)
  const before = split < 0 ? rest : rest.slice(0, split)
  const spec = (path: string): string => (path.startsWith(':/') ? `${ROOT}/${path.slice(2)}` : path.replace(/^:\((?:top|[^)]*,top)[^)]*\)/, `${ROOT}/`).replace(/^:\([^)]*\)/, ''))
  const paths = (takesWord = ''): void => {
    for (const path of [...operands(before, takesWord), ...after]) if (!/^:[!^]/.test(path)) wrote(read, scope, spec(path), true)
  }
  const whole = (): void => wrote(read, scope, '.', true, true)
  const nothingNamed = after.length === 0 && operands(before).length === 0
  switch (verb) {
    case 'mv':
    case 'rm':
      return paths()
    case 'restore':
      if (flagged(before, /^(?:-S|--staged)$/) && !flagged(before, /^(?:-W|--worktree)$/)) return
      if (flagged(before, /^--pathspec-from-file/)) read.unsure = true
      return paths('-s --source')
    case 'checkout':
      if (after.length > 0) {
        for (const path of after) wrote(read, scope, spec(path), true)
        return
      }
      if (flagged(before, /^(?:-b|-B|--orphan)$/)) return
      if (flagged(before, /^(?:-f|--force)$/)) whole()
      return paths('-t --track --conflict')
    case 'switch':
      return flagged(before, /^(?:-f|--force|--discard-changes)$/) ? whole() : undefined
    case 'clean':
      if (flagged(before, /^(?:-\w*n|--dry-run)/) || !flagged(before, /^(?:-\w*f|--force)/)) return
      return nothingNamed ? wrote(read, scope, '.', true) : paths('-e --exclude')
    case 'apply':
    case 'am':
      if (flagged(before, /^--(?:check|stat|numstat|summary)$/) && !flagged(before, /^--apply$/)) return
      for (const folder of optionValues(before, /^--directory$/)) wrote(read, scope, folder)
      read.unsure = true
      return
    case 'stash': {
      const what = operands(before)[0] ?? 'push'
      if (/^(?:list|show|drop|clear|create|store)$/.test(what)) return
      if (after.length > 0) for (const path of after) wrote(read, scope, spec(path), true)
      else whole()
      return
    }
    case 'reset':
      return flagged(before, /^--(?:hard|merge|keep)$/) ? whole() : undefined
    case 'checkout-index':
    case 'read-tree':
    case 'filter-branch':
    case 'filter-repo':
      return whole()
    case 'clone': {
      const to = operands(before, '-b --branch --depth -o --origin -c --reference')[1]
      if (to !== undefined) wrote(read, scope, to)
    }
  }
}

function fastedit(read: Reading, scope: Scope, args: readonly string[]): void {
  const [verb, ...paths] = operands(args, FASTEDIT_WORDS)
  if (verb === undefined || /^(?:read|search|diff|doctor|init|pull|mcp-install)$/.test(verb) || flagged(args, /^(?:--dry-run|-h|--help)$/)) return
  if (verb === 'job' ? /^(?:plan|status|cancel)$/.test(paths[0] ?? '') : false) return
  if (verb === 'multi-edit' || verb === 'job') read.unsure = true
  else if (verb === 'duplicate') wrote(read, scope, paths[1] ?? '')
  else if (verb === 'split' || verb === 'join') for (const path of optionValues(args, /^(?:--out|-o)$/)) wrote(read, scope, path)
  else if (verb === 'move-to-file') for (const path of paths.slice(1)) wrote(read, scope, path)
  else wrote(read, scope, paths[0] ?? '', verb === 'rename-all')
}

const PERL_RUBY = set('perl ruby')
/** The inline code of an interpreter's call, and the words that are no option and no code. */
function codeOf(name: string, args: readonly string[]): { code: string[]; files: string[] } {
  // perl -I and ruby -I take a folder, and -M a module, so a letter that ends one of them is no -e.
  const given = PERL_RUBY.has(name) ? /^-(?![MImxV])\w*[eE]$/ : /^-\w*[eEcr]$/
  const code: string[] = []
  const files: string[] = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!
    if (files.length === 0 && (given.test(arg) || /^(?:-p|-pe|--eval|--print)$/.test(arg))) {
      if (args[i + 1] !== undefined && !(arg === '-p' && PERL_RUBY.has(name))) code.push(args[++i]!)
    } else if (files.length === 0 && arg === '-m') i++
    else if (!arg.startsWith('-') || arg === '-') files.push(arg)
  }
  return { code, files }
}

const DESIGN_WORDS = /\bdesign\b|trddgrep|prrdgrep|specgrep|\bTRDD|\bPRRD/i
// The command of the requirements converter and the ids of its switches (TRDD-WYTB5TM5), which all begin with these
// words. WHY: a nested session takes a slash command as the person's (origin sdk, seen in the converter's live trial),
// so a subagent's `claude -p '/requirements-convert <draft-id>'` would start writes of golden rules, and one that turns
// requirements-converter.auto on would allow them, though neither names the design folder.
const CONVERTER_WORDS = /requirements-convert/i

function claude(read: Reading, args: readonly string[], from: From): void {
  if (args[0] === 'plugin' || args[0] === 'plugins') return pluginChange(read, args)
  if (args.length > 0 && /^(?:mcp|config|doctor|update|install|auth|agents|setup-token|project|-v|--version|-h|--help)$/.test(args[0]!)) return
  const text = args.join(' ')
  const said = `${text} ${from.stdin ?? ''}`
  if (DESIGN_WORDS.test(said) || CONVERTER_WORDS.test(said) || text.includes(OPEN) || from.piped || from.listed) read.session = true
}

/** A plugin or marketplace the claude command would switch, remove or update; '' for all, OPEN for one that cannot be read. */
export type PluginChange = { change: string; plugin?: string; marketplace?: string }
const PLUGIN_CHANGES = /^(?:enable|disable|uninstall|remove|update|install|i)$/
// remove, its short alias, and update (claude plugin marketplace --help, 2.1.358).
const MARKETPLACE_CHANGES = /^(?:remove|r[m]|update)$/

/**
 * TRDD-SIADVR8L point 2: a subagent may not switch this plugin or its marketplace on or off, remove or update it through
 * the claude command; pluginTouched tells, from the target, whether it is this plugin. Every other plugin command passes.
 */
function pluginChange(read: Reading, args: readonly string[]): void {
  const [verb, ...rest] = operands(args.slice(1), '--scope -s')
  if (verb === 'marketplace') {
    const [what, name] = rest
    if (what !== undefined && MARKETPLACE_CHANGES.test(what)) read.claudePlugin.push({ change: `claude ${args[0]} marketplace ${what}`, marketplace: name ?? '' })
  } else if (verb !== undefined && PLUGIN_CHANGES.test(verb)) {
    read.claudePlugin.push({ change: `claude ${args[0]} ${verb}`, plugin: flagged(args, /^--all$/) ? '' : (rest[0] ?? '') })
  }
}

/** A script file a program runs: a pillar CLI by any path, or one whose own name says it changes files. */
function scripted(read: Reading, scope: Scope, script: string, args: readonly string[], from: From): void {
  const tool = pillarName(script)
  if (PILLAR_VERBS.has(tool)) read.cli ??= pillarWrite(tool, args.slice(args.indexOf(script) + 1), from.listed)
  else if (WRITE_NAME.test(programName(script))) for (const path of operands(args)) wrote(read, scope, path)
}

function interpreted(read: Reading, scope: Scope, name: string, args: readonly string[], from: From): void {
  const awk = /awk$/.test(name)
  let { code, files } = awk ? { code: [] as string[], files: operands(args, '-F -v -f -i') } : codeOf(name, args)
  if (name === 'deno' && files[0] === 'eval') code = files.splice(0, 2).slice(1)
  if (awk && !flagged(args, /^-f/)) code = files.splice(0, 1)
  // perl -i, ruby -i, gawk -i inplace: the files are rewritten in place.
  const inPlace = awk ? optionValues(args, /^-i$/).includes('inplace') : PERL_RUBY.has(name) && flagged(args, /^-(?![MImxVeE])[a-zA-Z0-9]*i/)
  if (inPlace) for (const file of files) wrote(read, scope, file)
  const script = files.find((file) => file !== 'run')
  if (code.length === 0 && script !== undefined && script !== '-') return scripted(read, scope, script, args, from)
  if (code.length === 0) {
    if (from.stdin !== undefined) code = [from.stdin]
    else if (from.piped) read.unsure = true
  }
  for (const text of code) {
    named(read, scope, text)
    // Printing is no write of a file.
    const told = text.replace(/\b(?:process|sys)\.(?:stdout|stderr)\.write(?:lines)?/g, '')
    if (awk ? AWK_WRITE.test(text) : WRITE_CALL.test(told)) read.unsure = true
  }
}

function finds(read: Reading, scope: Scope, args: readonly string[], from: From): void {
  const tests = args.findIndex((arg) => /^(?:-(?![HLPEX]$)|[(!])/.test(arg))
  const starts = (tests < 0 ? args : args.slice(0, tests)).filter((arg) => !arg.startsWith('-'))
  if (starts.length === 0) starts.push('.')
  // Which of the files it finds it changes cannot be read, so a design path anywhere in the command (-path './design/*')
  // refuses it. Its start folders count as written, and all beneath them when its names can be a card's.
  const names = optionValues(args, /^-i?name$/).map((name) => name.replaceAll(STAR, '*'))
  const cards = names.length === 0 || names.some((name) => /(?:\*|\.md)$/i.test(name))
  const changes = (): void => {
    read.unsure = true
    for (const start of starts) wrote(read, scope, start, cards)
  }
  for (const path of optionValues(args, /^-(?:fprint|fprint0|fprintf|fls)$/)) wrote(read, scope, path)
  if (args.includes('-delete')) changes()
  args.forEach((arg, i) => {
    if (!/^-(?:exec|execdir|ok|okdir)$/.test(arg)) return
    const rest = args.slice(i + 1)
    const end = rest.findIndex((word) => word === ';' || word === '+')
    const before = read.writes.length
    for (const start of starts) program(read, scope, (end < 0 ? rest : rest.slice(0, end)).map((word) => word.replaceAll('{}', `${start}/${OPEN}`)), { ...from, piped: false, stdin: undefined, input: undefined })
    if (read.writes.slice(before).some((write) => write.path.includes(OPEN))) changes()
  })
}

/** The program a wrapper runs: what follows its own options, assignments and words. */
function wrapped(name: string, args: readonly string[]): string[] {
  const valued = set(WRAPPERS.get(name) ?? '')
  let own = WRAPPER_WORDS.get(name)
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!
    if (arg === '--') return args.slice(i + 1)
    if (valued.has(arg)) i++
    else if (arg.startsWith('-') || /^[A-Za-z_]\w*=/.test(arg)) continue
    else if (own === undefined) return args.slice(i)
    // `npm run x` and `uv sync` run no program named on the line; `yarn jest` does.
    else if (!own.test(arg)) return name === 'yarn' ? args.slice(i) : []
    else own = undefined
  }
  return []
}

/**
 * TRDD-F3A04NRW point 9: options in front of the word plugin (claude --verbose plugin disable x, claude --model haiku plugin
 * disable x; Claude Code 2.1.358 takes them there) hid the plugin command from pluginChange. Every word in front of it must
 * be an option or may be one's value. claude() still reads the whole call as a session, since such a word may be a prompt.
 */
function pluginAfterOptions(read: Reading, args: readonly string[]): void {
  const at = args.findIndex((arg, i) => i > 0 && /^plugins?$/.test(arg) && args.slice(0, i).every((word, j) => word.startsWith('-') || (args[j - 1] ?? '').startsWith('-')))
  if (at > 0) pluginChange(read, args.slice(at))
}

/**
 * TRDD-F3A04NRW point 4: what a shell is given past its options: a command (-c, and -c in a group of letters), the files it
 * reads first (--rcfile, --init-file), the script, and the words after the script or command. -o, +o, -O and +O take a word
 * of their own, also in a group (-eo pipefail, -euo pipefail); -- and - end the options; -s, or no script, reads the input.
 */
function shellCall(args: readonly string[]): { command: string | undefined; rc: string[]; script: string | undefined; words: string[] } {
  let command = false
  let input = false
  const rc: string[] = []
  let at = 0
  for (; at < args.length; at++) {
    const arg = args[at]!
    if (arg === '--' || arg === '-') {
      at++
      break
    }
    const file = /^--(?:rcfile|init-file)(?:=(.*))?$/.exec(arg)
    if (file !== null) {
      const path = file[1] ?? args[++at]
      if (path !== undefined) rc.push(path)
    } else if (arg.startsWith('--')) continue
    else if (!/^[-+][A-Za-z]+$/.test(arg)) break
    else
      for (const letter of arg.slice(1)) {
        if (letter === 'c') command = true
        else if (letter === 's') input = true
        else if (letter === 'o' || letter === 'O') at++
      }
  }
  const rest = args.slice(at)
  if (command) return { command: rest[0] ?? '', rc, script: undefined, words: rest.slice(1) }
  if (input || rest.length === 0) return { command: undefined, rc, script: undefined, words: rest }
  return { command: undefined, rc, script: rest[0], words: rest.slice(1) }
}

/** TRDD-F3A04NRW: the variables printf -v or print -v sets: the word after -v (or after a group of letters that ends in v), or what follows -v in the same word. */
function printTargets(args: readonly string[]): string[] {
  const found: string[] = []
  for (let i = 0; i < args.length && args[i] !== '--' && args[i]!.startsWith('-'); i++) {
    const option = /^-[A-Za-z]*v(.*)$/.exec(args[i]!)
    if (option === null) continue
    const target = option[1] !== '' ? option[1] : args[++i]
    if (target !== undefined) found.push(target)
  }
  return found
}

function program(read: Reading, scope: Scope, args: readonly string[], from: From): void {
  const first = args[0]
  if (first === undefined) return
  const name = programName(first)
  const rest = args.slice(1)
  const tool = pillarName(first)
  // TRDD-F3A04NRW point 1: a program that could read a file a here-document was copied into as code.
  if (INTERPRETERS.has(name) || first.includes(OPEN)) docs.code = true
  // A test ([ or [[) has no name left once the marks are out of it: it writes nothing.
  if (name === '' && !first.includes(OPEN)) return
  if (PILLAR_VERBS.has(tool)) {
    read.cli ??= pillarWrite(tool, rest, from.listed)
    return
  }
  const all = (paths: readonly string[], tree = false): void => {
    for (const path of paths) wrote(read, scope, path, tree)
  }
  const shell = (text: string): void => walk(read, text, copyOf(scope), from.depth + 1)
  // TRDD-F3A04NRW point 3: a file the command reads as shell code is read in the folder the command stands in.
  const source = (file: string): void => {
    read.sources.push({ path: sourceAt(scope.cwd, file), cwd: scope.cwd })
  }
  if (TYPISTS.has(name)) read.starts ??= typedAutomation(rest.join(' '))
  // TRDD-F3A04NRW: after these a program's name may run something else (cleanAt).
  if (name === 'alias' || name === 'hash' || name === 'enable') docs.defined = true
  // TRDD-F3A04NRW: printf -v (bash, zsh) and print -v (zsh) set a variable to what they print.
  if (name === 'printf' || name === 'print') for (const target of printTargets(rest)) assign(scope, target, [OPEN], false)
  if (name === 'cd' || name === 'pushd' || name === 'chdir') {
    const to = operands(rest)[0] ?? '~'
    scope.cwd = to === '-' ? OPEN : joined(scope.cwd, to)
    named(read, scope, scope.cwd)
    read.names.add(scope.cwd)
  } else if (name === 'popd') {
    scope.cwd = OPEN
  } else if (/^(?:export|declare|typeset|local|readonly)$/.test(name)) {
    // TRDD-F3A04NRW: a value they set never counts as the command's own text (their words are seen here only as expanded),
    // a name reference (-n) stands for another variable, and a name that cannot be read may be any variable.
    const reference = rest.some((arg) => /^-[A-Za-z]*n/.test(arg))
    for (const arg of rest) {
      const at = arg.indexOf('=')
      if (at > 0) assign(scope, arg.slice(0, at), reference ? [OPEN] : [arg.slice(at + 1)], false)
      else if (arg.includes(OPEN)) assign(scope, OPEN, [OPEN], false)
    }
  } else if (/^(?:read|mapfile|readarray|getopts)$/.test(name)) {
    // TRDD-F3A04NRW: with no name, read sets REPLY and mapfile MAPFILE; getopts also sets OPTARG and OPTIND.
    const given = operands(rest)
    const targets = given.length > 0 ? given : [name === 'read' ? 'REPLY' : 'MAPFILE']
    for (const target of name === 'getopts' ? [...targets, 'OPTARG', 'OPTIND'] : targets) assign(scope, target, [OPEN], false)
  } else if (name === 'eval') {
    walk(read, rest.join(' '), scope, from.depth + 1)
  } else if (name === '.' || name === 'source') {
    // TRDD-SIADVR8L point 6: a batch of a reviewer wrote in design from shell functions of a file it sourced, and only the
    // file's name was read. The hook reads the file as part of the command; a file it cannot read makes it unsure.
    const file = operands(rest)[0]
    if (file !== undefined) source(file)
  } else if (name === 'trap') {
    shell(rest[0] ?? '')
  } else if (SHELLS.has(name)) {
    // TRDD-F3A04NRW point 4: the options with a word of their own (-o, +o, -O, +O, --rcfile, --init-file) hid the script,
    // and a shell that reads its input (bash < x.sh, bash -s < x.sh) read no script at all.
    const call = shellCall(rest)
    call.rc.forEach(source)
    if (call.command !== undefined) shell(call.command)
    else if (call.script !== undefined) {
      scripted(read, scope, call.script, rest, from)
      // The same for a script a shell runs: its text is read as part of the command.
      source(call.script)
    } else if (from.stdin !== undefined) shell(from.stdin)
    else if (from.input !== undefined) source(from.input)
    else if (from.piped) read.unsure = true
  } else if (WRAPPERS.has(name)) {
    const run = wrapped(name, rest)
    if (/^(?:su|watch|script|flock|env)$/.test(name)) rest.filter((arg) => /\s/.test(arg)).forEach(shell)
    const inside = copyOf(scope)
    if (name === 'env') for (const folder of optionValues(rest, /^-C$/)) inside.cwd = joined(inside.cwd, folder)
    if (name !== 'xargs' && name !== 'parallel') return program(read, inside, run, from)
    // What xargs adds at the end, or puts in the place of its mark, cannot be read.
    const slot = optionValues(rest, /^-[IJ]$/)[0] ?? '{}'
    const filled = run.map((word) => word.replaceAll(slot, OPEN))
    program(read, inside, run.length > 0 && !run.some((word) => word.includes(slot)) ? [...filled, OPEN] : filled, { ...from, piped: false, stdin: undefined, input: undefined, listed: true })
  } else if (name === 'claude') {
    pluginAfterOptions(read, rest)
    claude(read, rest, from)
  } else if (INTERPRETERS.has(name) || first.includes(OPEN)) {
    interpreted(read, scope, name, rest, from)
  } else if (name === 'git') {
    git(read, scope, rest)
    named(read, scope, from.stdin ?? '')
  } else if (name === 'fastedit') {
    fastedit(read, scope, rest)
  } else if (name === 'find') {
    finds(read, scope, rest, from)
  } else if (COPIES.has(name)) {
    copies(read, scope, name, rest)
  } else if (ALL.has(name)) {
    if (/zip2?$|^(?:un)?xz$/.test(name) && flagged(rest, /^(?:-\w*[clt]|--stdout|--list|--test)/)) return
    all(operands(rest, TAKES_WORD.get(name)), TREES.has(name))
  } else if (name === 'dd') {
    all(rest.filter((arg) => arg.startsWith('of=')).map((arg) => arg.slice(3)))
  } else if (name === 'sed') {
    if (!flagged(rest, /^(?:-[a-zA-Z]*i|--in-place)/)) return
    // The first word is the script, unless -e or -f gave it; the empty one is the suffix of BSD's -i ''.
    const paths = operands(rest, '-e -f -ne -nf -Ee -re --expression --file').filter((path) => path !== '')
    all(flagged(rest, /^(?:-[nErsuz]*[ef]$|--expression|--file)/) ? paths : paths.slice(1))
  } else if (name === 'sd') {
    all(operands(rest).slice(2))
  } else if (name === 'yq') {
    if (flagged(rest, /^(?:-\w*i\w*|--in-?place)$/)) all(operands(rest).slice(1))
  } else if (name === 'patch') {
    if (flagged(rest, /^--(?:dry-run|check)$/)) return
    all([...optionValues(rest, /^(?:-d|--directory|-o|--output)$/), ...operands(rest, '-p -d -i -o -F -B -D -r --directory --output --input')])
    named(read, scope, from.stdin ?? '')
    read.unsure = true
  } else if (name === 'tar' || name === 'bsdtar') {
    const into = optionValues(rest, /^(?:-C|--directory)$/)
    if (/x/.test(rest[0] ?? '') || flagged(rest, /^--(?:extract|get)$/)) all(into.length > 0 ? into : ['.'])
    else all(optionValues(rest, /^-?\w*c\w*f$/))
  } else if (name === 'unzip') {
    all([optionValues(rest, /^-d$/)[0] ?? '.'])
  } else if (!READERS.has(name)) {
    if (name === 'wget') all(optionValues(rest, /^-[OP]$/))
    all(optionValues(rest, /^(?:-o|--out(?:put)?(?:[-_]?(?:dir|file|path))?|--outfile|--report[-_]?dir)$/))
    if (flagged(rest, /^--(?:write|fix|in-?place)$/) || WRITE_NAME.test(name)) all(operands(rest))
    // A shell script run by its own path (./run.sh): the hook reads it as part of the command (TRDD-SIADVR8L point 6).
    // WHY spelled `(?:ba|z|k)?sh` and not as an alternation of the four names: CPV 5.32.1 reads a `|` right before such a
    // name as a pipe into a shell and reports a command injection (a false CRITICAL that blocks the release). Same match.
    if (/\.(?:ba|z|k)?sh$/i.test(name)) source(first)
  }
}

/** The literal text of a word with no quote and nothing to expand: how a reserved word is spelled. */
const plainText = (word: Word | undefined): string | undefined => (word?.length === 1 && word[0]!.kind === 'text' && !word[0]!.quoted ? unbraced(word[0]!.text) : undefined)

/** The variables a reading starts with, set by no command: a word that holds one of them is still the command's own (ownPiece), and cleanAt asks whether the command set one. */
const PRESET: ReadonlyMap<string, readonly string[]> = new Map([
  ['HOME', ['~']],
  ['TMPDIR', ['/tmp']],
  ['CLAUDE_PROJECT_DIR', [ROOT]],
])
/** TRDD-F3A04NRW point 2: $_, BASH_COMMAND and BASH_ARGV hold words of the commands before, the path of a program that only ran included. */
const LAST_WORD = /\$\{?(?:_|BASH_COMMAND|BASH_ARGV)(?![A-Za-z0-9_])/

/**
 * TRDD-F3A04NRW point 1: whether a step only copies its here-documents into a file: cat with its output in a file, or tee;
 * its output not piped on; its words and the names of its files the command's own text (ownWords), and nothing run in an
 * unquoted here-document. A variable the command set from what is not its own text does not count (read R, a for loop,
 * R set by a substitution that reads a here-document: such a value may come from a here-document's text). WHY: a subagent's report that only mentioned a
 * card was refused when the report's own path started with a variable (cat > "$R/x.md" <<EOF), which 0.5.0 passed.
 */
function copiesDoc(step: Extract<Step, { kind: 'command' }>, scope: Scope, clean: boolean): boolean {
  const program = headOf(step)
  if (step.pipesOut || (program !== 'tee' && !(program === 'cat' && step.redirects.some((redirect) => WRITING_OPS.has(redirect.op))))) return false
  if (!ownWords(step, scope, clean)) return false
  return step.redirects.every(({ op, word, body }) => (op !== '<<' && op !== '<<-') || word.some((piece) => piece.quoted) || runsIn(body ?? '').length === 0)
}

/** The program a step runs, by name; undefined when its name cannot be read. */
function headOf(step: Extract<Step, { kind: 'command' }>): string | undefined {
  const head = step.words.map(plainText).find((plain) => plain === undefined || !/^[A-Za-z_]\w*\+?=/.test(plain))
  return head === undefined ? undefined : programName(head)
}

/** Whether every word and file name of a step is the command's own text (ownPiece): nothing in it comes from what a step wrote, read or ran. */
const ownWords = (step: Extract<Step, { kind: 'command' }>, scope: Scope, clean: boolean): boolean =>
  [...step.words, ...step.redirects.map((redirect) => redirect.word)].flat().every((piece) => ownPiece(piece, scope, clean))

/**
 * TRDD-F3A04NRW: whether a piece of a word is the command's own text. WHY: the text that a step only copies into a file is
 * kept apart as data (copiesDoc), which holds only while nothing a step wrote, read or ran can become the copy's path. A
 * text is the command's own; so is a variable it did not set (its environment); one it set counts as the text it was set
 * to, put in its place, however many steps deep (assign: a report's own path in "$F" after F="$OUT/x.md", passed by 0.5.0,
 * was refused). A substitution counts only where its output is such text or cannot be steered by the command (ownRun).
 */
function ownPiece(piece: Piece, scope: Scope, clean: boolean): boolean {
  if (piece.kind === 'text') return true
  if (piece.kind === 'run') return ownRun(piece.text, scope, clean)
  return piece.kind === 'var' && piece.text !== '' && !scope.foreign.has(ANY) && !scope.foreign.has(piece.text)
}

/** A word of date that prints numbers and separators alone (+%Y%m%d_%H%M%S%z): no letter and no slash for a format to spell a path with. */
const DATE_WORD = /^(?:-u|--utc|\+(?:%[YmdHMSzsjyFTuN%]|[0-9_:.T+-])*)$/
/** The main checkout as the rule of reports finds it (git worktree list --porcelain | sed -n '1s/^worktree //p'), word by word. */
const MAIN_CHECKOUT = JSON.stringify([
  ['git', 'worktree', 'list', '--porcelain'],
  ['sed', '-n', '1s/^worktree //p'],
])
/** The text of a word made of text alone; undefined when anything in it is expanded. */
const literalOf = (word: Word): string | undefined => (word.every((piece) => piece.kind === 'text') ? word.map((piece) => piece.text).join('') : undefined)

/**
 * TRDD-F3A04NRW: the command substitutions whose output is the command's own: dirname of a word of its own whose last part
 * can be read (dirnameOf); date with a format of numbers alone; and the main checkout from git (MAIN_CHECKOUT), while the
 * command has changed nothing git reads (cleanAt; git worktree list follows no core.worktree). WHY these alone: any other
 * program may print what the command wrote or read before (cat, read, ls, find), and a format with letters may spell a
 * design path (date +design).
 */
function ownRun(text: string, scope: Scope, clean: boolean): boolean {
  const dirname = dirnameOf(text, scope)
  if (dirname !== undefined) return dirname.word.every((piece) => ownPiece(piece, scope, clean))
  if (!/^\s*(?:date|git)\s/.test(text)) return false
  const steps = stepsOf(text)
  const words: string[][] = []
  for (const step of steps) {
    const each = step.kind === 'command' && step.redirects.length === 0 ? step.words.map(literalOf) : [undefined]
    if (each.some((word) => word === undefined)) return false
    words.push(each as string[])
  }
  if (words.length === 1 && words[0]![0] === 'date') return words[0]!.slice(1).every((word) => DATE_WORD.test(word))
  const first = steps[0]
  return clean && JSON.stringify(words) === MAIN_CHECKOUT && first?.kind === 'command' && first.pipesOut
}

/**
 * TRDD-F3A04NRW: whether nothing the reading has seen so far could change what git gives as the main checkout: no write,
 * nothing run or sourced, no folder changed, no variable set (GIT_DIR, HOME, PATH) and no function, alias or hash made.
 * What a program this reader does not know does stays unseen (A GUARD, NOT A SANDBOX, at the top of this file). An
 * interpreter run before (docs.code) also makes every here-document count (readAs), so no test can tell the two apart;
 * the check stays, since relaxing none is the order. Asked at each step, so it looks at the few preset variables alone:
 * any other the command set makes the map larger than PRESET.
 */
const cleanAt = (read: Reading, scope: Scope): boolean =>
  doesNothing(read) && !docs.code && !docs.defined && scope.cwd === docs.cwd && scope.foreign.size === 0 && scope.vars.size === PRESET.size && [...PRESET].every(([name, values]) => scope.vars.get(name) === values)

/**
 * The coordinator's order of 2026-12-27 (TRDD-F3A04NRW point 1): mkdir makes a folder and reads no file, so in a command that
 * copies a here-document into a file its writes join those of the copy (mkdir -p "$R" && cat > "$R/x.md" <<EOF, the usual
 * way a report is written, which 0.5.0 passed). Only with words of its own (ownWords): a substitution in it runs a command,
 * of which only those ownRun reads count, and no other program joins.
 */
const makesFolder = (step: Extract<Step, { kind: 'command' }>, scope: Scope, clean: boolean): boolean => headOf(step) === 'mkdir' && ownWords(step, scope, clean)

/**
 * TRDD-F3A04NRW points 2 and 7: the role of each word of a simple command. 'ran' for the program, 'said' for what is
 * searched for or printed (a pattern of grep, rg, ag or ack, the words of echo and printf, a name or path test of find),
 * 'named' for the rest. The guard counts a said word as before; the tool hint does not count it.
 */
const SEARCHERS = set('grep egrep fgrep rg ag ack')
const SEARCH_WORDS = '-A -B -C -m -d -D -g -t -T -j -M -E --max-count --context --after-context --before-context --include --exclude --exclude-dir --label --glob --type --type-not --max-depth --threads --max-columns --encoding --color --colour'
const FIND_TESTS = /^-(?:i?name|i?path|i?wholename|i?regex|i?lname)$/
type Role = 'ran' | 'said' | 'named'
function rolesOf(args: readonly string[]): Role[] {
  const roles: Role[] = args.map((_, at) => (at === 0 ? 'ran' : 'named'))
  const name = programName(args[0] ?? '')
  if (name === 'echo' || name === 'printf') return roles.map((role, at) => (at === 0 ? role : 'said'))
  if (name === 'find') for (let at = 1; at < args.length - 1; at++) if (FIND_TESTS.test(args[at]!)) roles[at + 1] = 'said'
  if (!SEARCHERS.has(name)) return roles
  const valued = set(SEARCH_WORDS)
  let given = false
  let first = -1
  for (let at = 1; at < args.length; at++) {
    const arg = args[at]!
    if (arg === '--') {
      if (first < 0) first = at + 1
      break
    }
    if (/^(?:-[A-Za-z]*e|--regexp)$/.test(arg)) {
      given = true
      if (at + 1 < args.length) roles[++at] = 'said'
    } else if (/^(?:-e.|--regexp=)/.test(arg)) {
      given = true
      roles[at] = 'said'
    } else if (/^(?:-[A-Za-z]*f|--file)$/.test(arg)) {
      given = true
      at++
    } else if (/^(?:-f.|--file=)/.test(arg)) given = true
    else if (valued.has(arg)) at++
    else if ((!arg.startsWith('-') || arg === '-') && first < 0) first = at
  }
  if (!given && first >= 0 && first < args.length) roles[first] = 'said'
  return roles
}

function command(read: Reading, step: Extract<Step, { kind: 'command' }>, scope: Scope, depth: number): void {
  // TRDD-F3A04NRW point 1: a step that only copies its here-documents into a file keeps their paths apart, and the unsure
  // target of the copy with them; so does a mkdir (makesFolder); readAs counts them once the whole command is read.
  const clean = cleanAt(read, scope)
  const copies = copiesDoc(step, scope, clean)
  const makes = !copies && makesFolder(step, scope, clean)
  if (copies && step.redirects.some(({ op }) => op === '<<' || op === '<<-')) docs.doc = true
  const outer = read.unsure
  if (copies || makes) read.unsure = false
  const before = read.writes.length
  commandStep(read, step, scope, depth, copies)
  if (copies) {
    docs.copied += read.writes.length - before
    if (read.unsure) docs.unsure = true
  } else if (makes) {
    docs.made += read.writes.length - before
    if (read.unsure) docs.madeUnsure = true
  }
  if (copies || makes) read.unsure = outer
}

function commandStep(read: Reading, step: Extract<Step, { kind: 'command' }>, scope: Scope, depth: number, copies: boolean): void {
  // A substitution runs wherever it stands: in a word, in the name of a file, in a here-document, in an array.
  const inner = (text: string): void => walk(read, text, copyOf(scope), depth + 1)
  for (const piece of [...step.words, ...step.redirects.map((redirect) => redirect.word)].flat()) {
    if (piece.kind === 'run') inner(piece.text)
    if (piece.kind === 'list') named(read, scope, piece.text)
  }
  let stdin: string | undefined
  let input: string | undefined
  for (const { op, word, body } of step.redirects) {
    if (op === '<<<') stdin = valuesOf(word, scope).join(' ')
    else if (op === '<<' || op === '<<-') {
      stdin = body ?? ''
      if (!word.some((piece) => piece.quoted)) for (const run of runsIn(stdin)) inner(run)
      // TRDD-SIADVR8L point 6: a here-document may be a script that the same command then sources or runs, which the hook
      // cannot read before it exists; the paths it names count when the command's writes are unsure. Those of a copy into a
      // file wait for readAs (TRDD-F3A04NRW point 1). To the tool hint they are text (point 7).
      if (copies) for (const name of namesIn(scope, stdin)) docs.names.add(name)
      else named(read, scope, stdin, 'said')
    } else {
      for (const path of valuesOf(word, scope)) {
        if (WRITING_OPS.has(op)) wrote(read, scope, path)
        else named(read, scope, joined(scope.cwd, path))
        // The file a shell reads its commands from (TRDD-F3A04NRW point 4).
        if (op === '<') input = path
      }
    }
  }
  const words = [...step.words]
  // TRDD-F3A04NRW: the assignments in front of a command, each read with those before it on the line, as the shell reads
  // them (A set to a value read from a file by a substitution, then B="$A" sets B from the file). They hold for that command alone: in front of a command, what they
  // changed is put back before its words are read. WHY not a copy of the scope: a copy for every step made a command of
  // thousands of assignments take seconds to read, where it took a tenth of a second.
  const before: Array<[string, readonly string[] | undefined, boolean]> = []
  for (; words.length > 0; words.shift()) {
    const plain = plainText(words[0])
    if (plain !== undefined && RESERVED.has(plain)) continue
    if (plain === 'function') {
      docs.defined = true
      words.shift()
      continue
    }
    const head = words[0]![0]
    const setting = head?.kind === 'text' && !head.quoted ? /^([A-Za-z_]\w*)(\+?)=/.exec(head.text) : null
    if (setting === null || head === undefined) break
    const word: Word = [{ ...head, text: head.text.slice(setting[0].length) }, ...words[0]!.slice(1)]
    const values = valuesOf(word, scope, false)
    for (const value of values) named(read, scope, value)
    const appended = setting[2] === '+'
    const own = !appended && word.every((piece) => ownPiece(piece, scope, cleanAt(read, scope)))
    before.push([setting[1]!, scope.vars.get(setting[1]!), scope.foreign.has(setting[1]!)])
    assign(scope, setting[1]!, appended ? [OPEN] : values, own)
  }
  if (words.length === 0) return
  if (!SPECIAL.has(plainText(words[0]) ?? ''))
    for (const [name, values, foreign] of before.reverse()) {
      if (values === undefined) scope.vars.delete(name)
      else scope.vars.set(name, values)
      if (!foreign) scope.foreign.delete(name)
    }
  const keyword = plainText(words[0])
  if (keyword === 'case') return
  if (keyword === 'for' || keyword === 'select') {
    const values = plainText(words[2]) === 'in' ? words.slice(3).flatMap((word) => valuesOf(word, scope)) : [OPEN]
    for (const value of values) named(read, scope, value)
    // TRDD-F3A04NRW: a loop's variable stands for words the shell may take from the disk (a glob), never for the command's own text.
    assign(scope, plainText(words[1]) ?? '', values.length === 0 || values.length > MANY ? [OPEN] : values, false)
    return
  }
  const args = words.flatMap((word) => valuesOf(word, scope))
  const roles = rolesOf(args)
  args.forEach((arg, at) => named(read, scope, arg, roles[at]))
  program(read, scope, args, { stdin, input, piped: step.piped, listed: false, depth })
}

function walk(read: Reading, text: string, scope: Scope, depth: number): void {
  if (depth > MAX_DEPTH) {
    read.unsure = true
    return
  }
  const outer: Scope[] = []
  let now = scope
  let previous: Step['kind'] | undefined
  for (const step of stepsOf(text)) {
    // TRDD-F3A04NRW: () with nothing in it follows a function's name (git() { ...; }): that program may then be the
    // function (cleanAt).
    if (step.kind === 'close' && previous === 'open') docs.defined = true
    previous = step.kind
    if (step.kind === 'open') {
      outer.push(now)
      now = copyOf(now)
    } else if (step.kind === 'close') now = outer.pop() ?? now
    // An arithmetic command, read as the commands dash would run in it (TRDD-BIZ604LV).
    else if (step.kind === 'run') walk(read, step.text, copyOf(now), depth + 1)
    else if (step.kind === 'unclosed') read.unsure = true
    else command(read, step, now, depth)
  }
}

/**
 * What a Bash command writes, as far as its text tells. TRDD-BIZ604LV: the Bash tool runs the user's shell, bash or zsh,
 * and where the two read a text apart (a quote in a double-quoted ${...}) it is read once as each reads it: what either
 * reading writes counts. `cwd`: the folder it starts in, '.' for the session's; a file the command sources is read in the
 * folder the command stood in there (TRDD-F3A04NRW point 3).
 */
export function readCommand(text: string, cwd = '.'): Reading {
  const outer = { dialect, diverged, work, budget, docs }
  try {
    dialect = 'bash'
    diverged = false
    const bash = readAs(text, cwd)
    if (!diverged) return bash
    dialect = 'zsh'
    return both(bash, readAs(text, cwd))
  } catch (error) {
    if (error !== TOO_COSTLY) throw error
    const read = reading('shell')
    read.unsure = true
    read.usesLast = true
    named(read, { cwd, vars: new Map(), foreign: new Set() }, unmarked(text))
    return read
  } finally {
    ;({ dialect, diverged, work, budget, docs } = outer)
  }
}

/** One reading. Its budget grows with the text: a reading in linear time never reaches it (WORK_PER_CHARACTER). */
function readAs(text: string, cwd: string): Reading {
  work = 0
  budget = WORK_BASE + WORK_PER_CHARACTER * text.length
  docs = { names: new Set(), unsure: false, code: false, copied: 0, doc: false, made: 0, madeUnsure: false, cwd, defined: false }
  const read = reading('shell')
  read.usesLast = LAST_WORD.test(text)
  walk(read, unmarked(text), { cwd, vars: new Map(PRESET), foreign: new Set() }, 0)
  // TRDD-F3A04NRW point 1: the paths of a here-document that a step only copied into a file count when the command could
  // read that file as code or paths: it sources or runs a shell file, runs an interpreter or a program whose name cannot
  // be read, writes anything else (rsync --files-from, tar -T and the like read a list of paths), or is unsure for
  // another reason. The copy's own target, which cannot be read, keeps the command unsure.
  // A mkdir joins only a command that copies a here-document; in any other its writes are as those of any program.
  if (docs.madeUnsure && !docs.doc) read.unsure = true
  if (read.unsure || read.sources.length > 0 || docs.code || read.writes.length > docs.copied + (docs.doc ? docs.made : 0) || read.cli !== undefined) {
    for (const name of docs.names) {
      if (!read.names.has(name)) read.said.add(name)
      read.names.add(name)
    }
  }
  if (docs.unsure || docs.madeUnsure) read.unsure = true
  return read
}

/**
 * One reading of what two readings of a command do: every write, path and link of either, and each flag either raised.
 * Also how the hook joins a file the command sources or runs to the command (TRDD-SIADVR8L point 6). A name is only
 * said when neither reading does more with it (TRDD-F3A04NRW point 7).
 */
export function both(a: Reading, b: Reading): Reading {
  const onlySaid = (read: Reading, name: string): boolean => !read.names.has(name) || read.said.has(name)
  return {
    by: a.by,
    writes: [...a.writes, ...b.writes],
    cli: a.cli ?? b.cli,
    unsure: a.unsure || b.unsure,
    session: a.session || b.session,
    starts: a.starts ?? b.starts,
    names: new Set([...a.names, ...b.names]),
    said: new Set([...a.said, ...b.said].filter((name) => onlySaid(a, name) && onlySaid(b, name))),
    ran: new Set([...a.ran, ...b.ran]),
    usesLast: a.usesLast || b.usesLast,
    links: [...a.links, ...b.links],
    sources: [...a.sources, ...b.sources],
    claudePlugin: [...a.claudePlugin, ...b.claudePlugin],
  }
}

const POWERSHELL_WRITE_HEAD =
  />|\b(?:Set|Add|Clear)-Content\b|\bOut-File\b|\b(?:New|Remove|Move|Copy|Rename|Set)-Item(?:Property)?\b|\bTee-Object\b|\bExport-\w+\b|\bExpand-Archive\b|\bInvoke-(?:Expression|WebRequest)\b|::(?:Write|Append|Delete|Move|Copy|Create)\w*\(/
const POWERSHELL_PROGRAMS = ['sc', 'ac', 'clc', 'ni', 'ri', 'mi', 'ci', 'cpi', 'rni', 'iex', 'iwr', 'del', 'erase', 'rd', 'rmdir', 'md', 'mkdir', 'rm', 'mv', 'cp', 'copy', 'move', 'ren', 'tee', 'fastedit', 'git', 'python', 'node']
const POWERSHELL_WRITE = new RegExp(`${POWERSHELL_WRITE_HEAD.source}|(?:^|[\\s;|&(])(?:${POWERSHELL_PROGRAMS.join('|')})(?=\\s)`, 'i')

/** A PowerShell command is not read word by word: one that writes at all and names a design folder cannot be told apart. */
export function readPowerShell(text: string): Reading {
  const slashed = unmarked(text).replace(/\\/g, '/')
  const read = reading('shell')
  read.cli = readCommand(slashed).cli
  read.unsure = POWERSHELL_WRITE.test(text.replace(/\d?>\s*(?:\$null|&\d)/gi, ''))
  named(read, { cwd: '.', vars: new Map(), foreign: new Set() }, slashed)
  return read
}

// ---- Any other tool ----------------------------------------------------------------------------------------------

const FILE_TOOLS: ReadonlySet<string> = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])
const wordsOfName = (name: string): string[] => name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().split(/[^a-z0-9]+/)
const WRITE_WORDS = set('write edit create delete remove move rename replace insert append update patch save put copy mkdir touch modify overwrite truncate apply export download upload multiedit')
const SHELL_WORDS = set('shell bash exec execute command terminal run powershell')
const SOURCE_KEY = /^(?:src|source|from)/i
const PATH_KEY = /(?:path|file|filename|dir|directory|folder|destination|dest|target|uri)s?$/i
const OUTPUT_KEY = /^(?:out|output|save|report|reports|dest|destination)[-_]?(?:dir|file|path|folder)?s?$/i
/** The key of a tool's input that names a command to run, so its bare name is meant as one. */
const COMMAND_KEY = /^(?:command|cmd|skill|slash_?command)$/i

/** Each text of a tool's input with the key it stands under, three levels deep. */
function texts(value: unknown, key = '', depth = 0): Array<[string, string]> {
  if (typeof value === 'string') return [[key, value]]
  if (typeof value !== 'object' || value === null || depth > 3) return []
  if (Array.isArray(value)) return value.flatMap((item) => texts(item, key, depth + 1))
  return Object.entries(value).flatMap(([name, item]) => texts(item, name, depth + 1))
}

/** A slash command of AUTOMATIONS in text typed into a terminal. */
function typedAutomation(text: string): Automation | undefined {
  return AUTOMATIONS.find(({ command: name }) => new RegExp(`(?:^|[\\s'"=])/(?:[\\w-]+:)?${name}(?![\\w-])`).test(text))
}

/** The automation a tool call would start: the command given to it whole, or a slash command at the start of a text. */
export function startedAutomation(tool: string, input: Record<string, unknown>): Automation | undefined {
  // A tool that compacts the conversation, by its name: compact, compact_after_turn. compact_table is none.
  const own = tool.startsWith('mcp__') ? wordsOfName(tool.slice(tool.lastIndexOf('__') + 2)) : []
  const compacts = own.includes('compact') && (own.length === 1 || own.some((word) => /^(?:turn|conversation|session|context|chat|now)$/.test(word)))
  return AUTOMATIONS.find(
    ({ command: name }) =>
      (name === 'compact' && compacts) ||
      texts(input).some(([key, text]) => new RegExp(`^\\s*/(?:[\\w-]+:)?${name}(?:\\s[^]*)?$`).test(text) || (COMMAND_KEY.test(key) && new RegExp(`^\\s*(?:[\\w-]+:)?${name}\\s*$`).test(text))),
  )
}

/** The keys of a tool.call event that are no argument of the tool. */
const RESERVED_KEYS = new Set(['tool', 'tool_use_id', 'agentId'])

/** What a tool call does, as far as its arguments tell. */
export function readCall(tool: string, call: Record<string, unknown>): Reading {
  return readInput(tool, Object.fromEntries(Object.entries(call).filter(([key]) => !RESERVED_KEYS.has(key))))
}

function readInput(tool: string, input: Record<string, unknown>): Reading {
  if (FILE_TOOLS.has(tool)) {
    const read = reading('file')
    for (const key of ['file_path', 'notebook_path', 'path']) {
      const path = input[key]
      if (typeof path === 'string' && path !== '') read.writes.push({ path: unmarked(path), tree: false, repo: false })
    }
    return read
  }
  const text = input.command ?? input.cmd ?? input.script
  if (tool === 'PowerShell') return readPowerShell(typeof text === 'string' ? text : '')
  if (tool === 'Bash' || tool === 'Monitor') return readCommand(typeof text === 'string' ? text : '')
  const words = wordsOfName(tool.startsWith('mcp__') ? tool.slice(tool.lastIndexOf('__') + 2) : tool)
  // ubs:ignore -- compares the type of a value (typeof), not a secret; nothing is authenticated.
  const read = typeof text === 'string' && words.some((word) => SHELL_WORDS.has(word)) ? readCommand(text) : reading('tool')
  read.by = 'tool'
  read.starts ??= startedAutomation(tool, input)
  const writes = words.some((word) => WRITE_WORDS.has(word))
  for (const [key, path] of texts(input)) {
    if (path === '' || path.length > 4096 || /[\0\n]/.test(path)) continue
    const from = words.includes('copy') || words.includes('upload') || words.includes('export') ? SOURCE_KEY.test(key) : false
    if ((writes && PATH_KEY.test(key) && !from) || OUTPUT_KEY.test(key)) read.writes.push({ path: unmarked(path.replace(/^file:\/\//, '')), tree: words.includes('delete') || words.includes('remove') || words.includes('move'), repo: false })
  }
  return read
}

// Asked in the hook's .catch, which has one second: no reader that could be what ran out of time, and a short text only.
const ANY_SHELL_WRITE_WORDS = ['tee', 'cp', 'mv', 'rm', 'rmdir', 'mkdir', 'touch', 'ln', 'dd', 'install', 'rsync', 'truncate', 'fastedit', 'patch', 'python\\d?', 'node', 'perl', 'ruby', 'eval', 'xargs', 'unlink', 'chmod', 'chown', 'sponge', 'tar', 'unzip', 'gzip', 'gunzip', 'wget', 'tmux', 'osascript']

// A shell file the command sources or runs (TRDD-SIADVR8L point 6): its text is what writes, and the .catch cannot read it.
const ANY_SHELL_SOURCE = /(?:^|[;&|(]\s*)(?:source|\.)\s|\.sh\b/

const ANY_SHELL_WRITE_REST =
  /(?:^|[;&|(]\s*)(?:(?:ba|z|da|k)?sh|claude)\s|\bcurl\b.{0,200}\s-\w*[oO]|\bfind\b.{0,200}\s-(?:delete|exec|ok)|\bsed\b.{0,200}\s-\w*i|\bgit\b.{0,200}\b(?:mv|rm|checkout|restore|clean|apply|stash|reset)\b|\b(?:trddgrep|prrdgrep|specgrep)\b.{0,200}(?:\b(?:edit|new|move|set|append|check-box|archive|fix|add|promote|demote|init)\b|--repair)/
const ANY_SHELL_WRITE = new RegExp(`>(?!\\s*(?:&|\\/dev\\/null))|\\b(?:${ANY_SHELL_WRITE_WORDS.join('|')})\\b|${ANY_SHELL_WRITE_REST.source}`)

/** Whether a call whose check failed is a write, so it is refused: a file tool, a command that may write, a writing tool. */
export function maybeWrites(tool: string, call: Record<string, unknown>): boolean {
  if (FILE_TOOLS.has(tool)) return true
  const text = call.command ?? call.cmd ?? call.script
  if (typeof text === 'string' && (tool === 'Bash' || tool === 'Monitor' || tool === 'PowerShell')) return text.length > 20_000 || ANY_SHELL_WRITE.test(text) || ANY_SHELL_SOURCE.test(text) || (tool === 'PowerShell' && POWERSHELL_WRITE.test(text))
  return wordsOfName(tool).some((word) => WRITE_WORDS.has(word)) || Object.keys(call).some((key) => OUTPUT_KEY.test(key))
}

// ---- Who is exempt -----------------------------------------------------------------------------------------------

// USER, 2026-12-07: "janitor background agents doing maintainance on the design files are to be considered an exception
// too, being no different than automated mods (mods too can spawn background agents, and those are to be considered part
// of the mods automated activity too, and consequently allowed to write in the design folder)." And later the same day:
// "those janitor agents are not janitor background agents. those are invoed from skills or commands, and must not be
// allowed to write to the design folder. the main ageny must do the changes by itself. no exceptions! the background
// agents of the janitor instead can write in the design folder since those are spawned by mods or chron for executing
// chores and maintainance".

/** The tiers of a plugin someone installed. The engine's own plugins (builtin) start what the person asks for, a /subtask fork say. */
const MOD_TIERS = set('prepend user append')

/** An agent that is about to start, as agent.spawn gives it. */
export type Spawn = { parentAgentId?: string | undefined; workflow?: unknown; resume?: unknown }

/**
 * Whether an agent may write in design: one a mod started. Only what the host sets is read (who raised the spawn, in which
 * loop), never its prompt, its description, its type or its name.
 * - The spawn's origin is a plugin a person installed (next.origin, which no plugin can set).
 * - Not while a subagent that is not exempt is at work (subagentAtWork: its run is under way, or its call runs through
 *   this guard), since that subagent may be what set the mod off. Seen live on 2.1.337: a spawn a subagent set off and one
 *   the main agent set off are the same event, field by field, and a mod's tool.call hook seated before this plugin runs
 *   before this guard sees the call; the run comes first whatever the order. Its cost: an agent a mod starts while such a
 *   subagent runs, one of the main agent's background workers say, may not write in design either.
 * - Never one that started in a subagent's loop, an exempt one's included; a workflow's; or one that only wakes (resume).
 *
 * NOT EXEMPT: an agent the main agent starts with its Agent tool, of any type, a janitor agent included, in any turn. A
 * janitor agent started in a turn a cron fire opened is the janitor's background chore, but nothing the engine gives a
 * hook tells that turn apart for sure: its prompt is stamped scheduled-trigger, which the types document and no live run
 * here has shown, and a subagent can bring the main agent to schedule one. So it is refused, an open gap. A janitor chore
 * a mod starts ($.agent.spawn) is a mod's spawn and passes.
 *
 * WHAT THIS CANNOT TELL: a mod that a subagent set off and that starts the agent after the subagent's run ended (a timer, a
 * file the subagent left for it, a message it queued), or that runs where no subagent run is seen (a teammate in a pane of
 * its own is another session).
 */
export function exemptAs(spawn: Spawn, by: { tier: string }, subagentAtWork: boolean): boolean {
  const { parentAgentId, workflow, resume } = spawn
  if (parentAgentId !== undefined || workflow !== undefined || resume !== undefined) return false
  return MOD_TIERS.has(by.tier) && !subagentAtWork
}

/**
 * The exempt agents a subagent's SendMessage to `to` reaches: from then on they would write for it, so they lose the
 * exemption. `to` is an id, a name or a teammate address, `name [ref]` included; with no list to look in, any of them.
 */
export function messagedIds(exempt: Iterable<string>, rows: ReadonlyArray<{ id: string; name?: string | undefined; teammateId?: string | undefined }> | undefined, to: string): string[] {
  const name = to.replace(/ \[[^\]]*\]$/, '')
  return [...exempt].filter((id) => {
    if (rows === undefined) return true
    const row = rows.find((each) => each.id === id)
    return name === id || (row !== undefined && (name === row.name || name === row.teammateId))
  })
}

// ---- What is said ------------------------------------------------------------------------------------------------

/** Why a call is refused. */
export type Breach =
  | { why: 'file' | 'shell' | 'tool' | 'unsure' | 'unplaced' | 'session' | 'guard' }
  | { why: 'cli'; verb: string }
  | { why: 'automation'; command: string }
  | { why: 'failed'; error: string }
  | { why: 'plugin'; change: string }

const ABOUT: Readonly<Record<Exclude<Breach['why'], 'cli' | 'automation' | 'failed' | 'plugin'>, string>> = {
  file: 'The file is in a design folder.',
  shell: 'This command writes in a design folder.',
  tool: 'This tool call writes in a design folder.',
  // TRDD-GKQV3AF2: inline code is read for the paths it names and never run, so a path spelled out inside it does not
  // tell where it writes; the text names what is read exactly instead: a write whose own words name its path.
  // TRDD-F3A04NRW point 12: also a recursive write or move whose path is cut at a part that cannot be read, in a folder
  // that holds this plugin's files: its value may hold /../, so it is refused, and for that reason, not as the plugin's file.
  unsure:
    "This command writes, and its text does not say where it writes (a path in a variable it did not set, or in inline code such as python - or node -e, which is read and not run); it names a design folder, or the folder it writes in holds this plugin's files. " +
    'If it writes somewhere else, write each file with a command whose own words name its path, such as fastedit or a redirect, or read in one command and write in another.',
  unplaced: 'The path it writes goes through a link that leads nowhere, so where it lands cannot be told.',
  session: 'It starts a Claude session about the design folder, which would write as a main agent.',
  // TRDD-SIADVR8L point 2: the switches, and since then the installed copy, the data folder and the list of installed
  // plugins: a change there could unload or change the guard.
  guard: "That file belongs to this plugin (its switches, its installed copy, its data folder or the list of installed plugins), and changing it could switch the design guard off.",
}

const aboutOf = (breach: Breach): string =>
  breach.why === 'cli'
    ? `${breach.verb} changes the design folder.`
    : breach.why === 'automation'
      ? `/${breach.command} sets off, or switches on, a mod that writes in the design folder, and only the person or the main agent may.`
      : breach.why === 'failed'
        ? `The check of this call failed (${breach.error}), so the write was not made.`
        : breach.why === 'plugin'
          ? `${breach.change} would switch, remove or update this plugin or its marketplace, the design guard with it, and only the person or the main agent may.`
          : ABOUT[breach.why]

/** What the subagent reads: why, and what to do instead. */
export function refusalText(breach: Breach): string {
  return (
    `Refused: only the main agent writes in a design folder, and this call comes from a subagent (a fork is one too). ${aboutOf(breach)} ` +
    'Do not look for another way. Save what you made as a file in the design_dev/ folder of the project and report its path to the main agent, ' +
    'or put the exact text to record in your report; only the main agent moves it into design/. Reading design files is allowed.'
  )
}

/** One line of the mod's log. No path and no command: a debug line never holds a tool's input (../debug-log/logic.ts). */
export function refusedLine(tool: string, agentId: string, breach: Breach): string {
  const why = breach.why === 'cli' ? breach.verb : breach.why === 'automation' ? `it starts /${breach.command}` : breach.why === 'failed' ? `the check failed: ${breach.error}` : breach.why === 'plugin' ? breach.change : breach.why
  return `design-guard: refused ${tool} of subagent ${agentId}: ${why}`
}

/**
 * TRDD-SIADVR8L point 3: what the guard answers when its own handler threw or ran out of time (the hook's .catch, which
 * knows only the call's text and has one second): a refusal of a subagent's call that may write and was not passed on;
 * nothing, so that the call goes on, for the main agent, a read, or a call already passed on (what came back stands).
 */
export function failedHandler(tool: string, agentId: string | undefined, call: Record<string, unknown>, called: boolean, kind: string): Breach | undefined {
  if (called || agentId === undefined || !maybeWrites(tool, call)) return undefined
  return { why: 'failed', error: kind }
}

/**
 * TRDD-SIADVR8L point 2: the first claude plugin command of a call that reaches this plugin (its name, given alone or with
 * its marketplace), its marketplace, all of them (no target), or a target that cannot be read; undefined when none does.
 * marketplace: this copy's, undefined for a copy loaded with --plugin-dir, which no marketplace command reaches.
 */
export function pluginTouched(changes: readonly PluginChange[], name: string, marketplace: string | undefined): string | undefined {
  const unread = (target: string): boolean => target === '' || target.includes(OPEN)
  for (const change of changes) {
    if (change.plugin !== undefined) {
      const [plugin, at] = change.plugin.split('@')
      if (unread(change.plugin) || (plugin === name && (at === undefined || at === marketplace))) return change.change
    } else if (change.marketplace !== undefined && marketplace !== undefined && (unread(change.marketplace) || change.marketplace === marketplace)) return change.change
  }
  return undefined
}

/** The marketplace of an installed copy (<config>/plugins/cache/<marketplace>/<name>/<version>); undefined for any other root. */
export function marketplaceOf(root: string, name: string): string | undefined {
  const parts = root.split(/[\\/]+/).filter((part) => part !== '')
  const at = parts.length - 4
  return at >= 1 && parts[at - 1] === 'plugins' && parts[at] === 'cache' && parts[at + 2] === name ? parts[at + 1] : undefined
}
