/**
 * The ONE decision "does this corpus get an index file, and which?" (TRDD-G8X0AJ8X, plan DD2/DD3, §5.1 Index location).
 *
 * WHY one function: the index build and `trddgrep env` must agree. env PREDICTS the build's decision without writing:
 * it walks the same steps in the same order and answers from read-only checks wherever the build would write or ask git.
 * Order (fixed, the type checker cannot see it):
 *   (1) corpus test (and the in-tree LOCAL folder is never an index corpus);
 *   (2) PROJECT only, build mode: write the line `*_index_3ps.db*` into design/.gitignore, re-read it. Predict mode with
 *       the line absent (env) writes nothing and asks predictMissingIgnoreLine: an unwritable target -> none ignore-unwritable;
 *       a tracked index -> none not-ignored; otherwise the index path;
 *   (3) `git -C <folder> check-ignore -q <basename>`: 0 ignored -> build; 1 -> warn + walk; 128/127/ENOENT -> build only
 *       behind a re-read line (PROJECT), loud when a `.git` entry exists (the fail-closed policy), silent otherwise.
 * Creates no folder and no file except step (2)'s .gitignore; the caller's openIndex makes the index folder.
 * No @/ imports: plain Node scripts load this file.
 */
import fs from 'fs'
import os from 'os'
import path from 'path'
import { spawnSync } from 'child_process'
import { corpusIdentity } from '../corpus-identity'
import { INDEX_FILE_SUFFIX, indexFileFor, localLayout, PROJECT_INDEX_FILE } from './state-dir'
import { scopeOfDesignDir } from './kinds'

/**
 * The single line that covers .db, -wal, -shm, -journal and .db.heal.json. The plan's C1 row also lists <index>.lock,
 * which the pattern covers, but no index code creates one: SQLite's own write lock is the build lock (index-build.ts).
 */
export const PROJECT_IGNORE_LINE = `*${INDEX_FILE_SUFFIX}*`

const CORPUS_ZONES = ['proposals', 'tasks', 'archived']

/** A design folder is a corpus root when it holds a zone folder or a TRDD-*.md (DD2); index files and .gitignore do not count. */
export function isCorpusRoot(designDir: string): boolean {
  let names: fs.Dirent[]
  try {
    names = fs.readdirSync(designDir, { withFileTypes: true })
  } catch {
    return false
  }
  return names.some((e) => (e.isDirectory() && CORPUS_ZONES.includes(e.name)) || (e.isFile() && /^TRDD-.*\.md$/.test(e.name)))
}

/**
 * The in-tree LOCAL folder <project>/.claude/local/design: LOCAL scope with no slug folder in its layout. It is never an
 * index corpus (LOCAL build rule, §5.1). WHY one exported predicate: resolveIndex and `index-verify --all` must skip the
 * same folders; a second inline copy would let --all try to place (and, with a bad CLAUDE_PROJECT_DIR, fail on) an index
 * the build never makes. Throw-free: scopeOfDesignDir and localLayout never read CLAUDE_PROJECT_DIR.
 * WHY home defaults to env.HOME (as localSlugDir does): a caller that passes a fake env must never classify against the real
 * HOME through os.homedir(); the USER roots, and so the in-tree verdict, come from the env it handed in. The folders of the agent groups are
 * the exception: groupOf also asks the account's own home folder, whatever the env says (TRDD-QZ340NAW).
 */
export function isInTreeLocal(designDir: string, env: Partial<NodeJS.ProcessEnv> = process.env, home: string = env.HOME ?? os.homedir()): boolean {
  if (scopeOfDesignDir(designDir, env, home) !== 'local') return false
  return (localLayout(path.resolve(designDir)) ?? localLayout(corpusIdentity(designDir)))?.slugDir === undefined
}

export type NoIndexReason = 'not-a-corpus' | 'not-ignored' | 'git-unavailable' | 'ignore-unwritable'
export type IndexDecision =
  | { kind: 'index'; file: string; note?: string; warning?: string }
  | { kind: 'none'; reason: NoIndexReason; warning?: string }

/** Append the single ignore line when absent; never rewrites other content. Throws on EACCES etc. */
export function ensureProjectIndexIgnore(designDir: string): void {
  const ignoreFile = path.join(designDir, '.gitignore')
  let existing = ''
  try {
    existing = fs.readFileSync(ignoreFile, 'utf8')
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err
  }
  if (existing.split(/\r?\n/).some((l) => l.trim() === PROJECT_IGNORE_LINE)) return
  const lead = existing === '' || existing.endsWith('\n') ? '' : '\n'
  fs.appendFileSync(ignoreFile, `${lead}${PROJECT_IGNORE_LINE}\n`)
}

function hasIgnoreLine(designDir: string): boolean {
  try {
    return fs.readFileSync(path.join(designDir, '.gitignore'), 'utf8').split(/\r?\n/).some((l) => l.trim() === PROJECT_IGNORE_LINE)
  } catch {
    return false
  }
}

/** Nearest existing ancestor (the index folder may not exist yet; `git -C` needs a real directory). */
function nearestExisting(dir: string): string {
  let d = dir
  while (!fs.existsSync(d)) d = path.dirname(d)
  return d
}

function hasGitEntry(dir: string): boolean {
  for (let d = nearestExisting(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return true
    if (path.dirname(d) === d) return false
  }
}

/** 0 ignored, 1 not ignored, 128 git could not answer (a missing git binary, ENOENT or 127, counts as 128). */
function checkIgnore(indexFile: string): 0 | 1 | 128 {
  const base = nearestExisting(path.dirname(indexFile))
  const status = runGit(base, ['check-ignore', '-q', path.relative(base, indexFile)])
  return status === 0 ? 0 : status === 1 ? 1 : 128
}

/** The one read-only git call: git's exit status, or 128 when git cannot answer (a missing binary, ENOENT or 127). */
function runGit(cwd: string, args: string[]): number {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' })
  if (r.error || r.status === null || r.status === 127) return 128
  return r.status
}

/**
 * predict mode (`trddgrep env`) for a PROJECT folder whose ignore line is absent: writes nothing and mirrors the build's
 * order. The build writes the line first and then asks check-ignore; so (2a) an unwritable target answers ignore-unwritable
 * before git is asked at all, and (2b) a tracked index answers not-ignored, because check-ignore never reports a tracked
 * file as ignored. WHY ls-files and not check-ignore here: the line is absent, so check-ignore would answer for a file
 * the build has not yet protected. Only exit 0 (tracked) changes the answer; 1, 128 and every other status keep the path.
 * WHY TRDD-YEQ6XT3E: env printed the index path for a tracked index that the build never opens.
 */
function predictMissingIgnoreLine(file: string, folder: string): IndexDecision {
  const ignoreFile = path.join(folder, '.gitignore')
  try {
    fs.accessSync(fs.existsSync(ignoreFile) ? ignoreFile : folder, fs.constants.W_OK)
  } catch {
    return { kind: 'none', reason: 'ignore-unwritable' }
  }
  const base = nearestExisting(folder)
  if (runGit(base, ['ls-files', '--error-unmatch', '--', path.relative(base, file)]) === 0) return { kind: 'none', reason: 'not-ignored' }
  return { kind: 'index', file, note: '(ignore line not yet present)' }
}

/**
 * mode 'build': performs step (2) and returns warnings the caller prints on stderr.
 * mode 'predict' (trddgrep env): never writes anything.
 */
export function resolveIndex(
  designDir: string,
  mode: 'build' | 'predict',
  env: Partial<NodeJS.ProcessEnv> = process.env,
  home: string = os.homedir(),
): IndexDecision {
  // The in-tree LOCAL folder gets no index (LOCAL build rule; TRDD-EOYBAMFS asks whether it should): builds nothing, creates no slug folder.
  if (isInTreeLocal(designDir, env, home) || !isCorpusRoot(designDir)) return { kind: 'none', reason: 'not-a-corpus' }
  const file = indexFileFor(designDir, env, home)
  const folder = path.dirname(file)
  const project = path.basename(file) === PROJECT_INDEX_FILE
  if (project) {
    if (mode === 'predict') {
      if (!hasIgnoreLine(folder)) return predictMissingIgnoreLine(file, folder)
    } else {
      try {
        ensureProjectIndexIgnore(folder)
      } catch (err) {
        return { kind: 'none', reason: 'ignore-unwritable', warning: `cannot write ${path.join(folder, '.gitignore')} (${(err as Error).message}); the index is NOT built and this answer comes from the full card walk` }
      }
      if (!hasIgnoreLine(folder)) {
        return { kind: 'none', reason: 'ignore-unwritable', warning: `${path.join(folder, '.gitignore')} does not hold the line ${PROJECT_IGNORE_LINE} after writing it; the index is NOT built and this answer comes from the full card walk` }
      }
    }
  }
  const code = checkIgnore(file)
  if (code === 0) return { kind: 'index', file }
  const addLine = project ? '' : `; add the line ${PROJECT_IGNORE_LINE} to a .gitignore that covers ${folder}`
  if (code === 1) {
    return { kind: 'none', reason: 'not-ignored', warning: `git does not ignore ${file} (it is tracked or un-ignored)${addLine}; the index is NOT built and this answer comes from the full card walk` }
  }
  // 128: git could not answer. Nothing can commit the file when the line was re-read (PROJECT); USER/LOCAL write no line.
  const repo = hasGitEntry(folder)
  const warning = repo ? `git could not answer \`check-ignore\` for ${file} although a .git entry exists${addLine}` : undefined
  if (project) return { kind: 'index', file, ...(repo ? { note: 'git-unavailable', warning } : {}) }
  return repo ? { kind: 'none', reason: 'git-unavailable', warning: `${warning}; the index is NOT built and this answer comes from the full card walk` } : { kind: 'index', file }
}
