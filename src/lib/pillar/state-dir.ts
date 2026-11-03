/**
 * The one resolver for the pillar index FILE (TRDD-G8X0AJ8X, plan DD2/DD4).
 *
 * WHY per scope: the USER directive is that the indexes are independent of ai-maestro, so there is no
 * shared host-wide directory, no ~/.aimaestro rung and no environment override. USER decision 2026-10-24:
 * the index lives in a folder named `design`, and its file name says which scope it serves:
 *   project_scope_index_3ps.db  in <project>/design
 *   local_scope_index_3ps.db    in <home>/.claude/projects/<slug>/design
 *   user_scope_index_3ps.db     in <home>/.claude/3-pillars/design
 * The index is a rebuildable cache and is never committed (openIndex makes sure the PROJECT design/.gitignore
 * ignores it); the cards are the truth.
 *
 * The CLI, the verifier and the reaper all resolve through this one function, so a corpus's index can
 * never be split across two files. CLAUDE_PLUGIN_DATA is deliberately NOT a rung: its value depends
 * on how the tool was launched, so the same corpus would get a different index depending on the launcher.
 *
 * No @/ imports: plain Node scripts load this file as well as the Next bundle. Creates nothing;
 * the caller creates the directory when it opens an index.
 */
import fs from 'fs'
import os from 'os'
import path from 'path'
import { corpusIdentity } from '../corpus-identity'
import { scopeOfDesignDir } from './kinds'

export const PROJECT_INDEX_FILE = 'project_scope_index_3ps.db'
export const LOCAL_INDEX_FILE = 'local_scope_index_3ps.db'
export const USER_INDEX_FILE = 'user_scope_index_3ps.db'
/** Every index file name ends with this; the verifier sweep and the PROJECT .gitignore patterns key on it. */
export const INDEX_FILE_SUFFIX = '_index_3ps.db'

/**
 * Resolve the index file of the corpus at `designDir` (a resolved corpus root).
 *  user    -> <home>/.claude/3-pillars/design/user_scope_index_3ps.db (one file, whatever userDesignRoot() points at;
 *             the sync evicts rows of any other root, so a changed USER root rebuilds instead of answering wrongly)
 *  project -> <project>/design/project_scope_index_3ps.db  (realpath, so two spellings share one file)
 *  local   -> <home>/.claude/projects/<slug>/design/local_scope_index_3ps.db, the sibling of the LOCAL wikimem
 *             `memory/` (DD2/DD14). Slug layout: the slug is taken from the path as given. In-tree
 *             <project>/.claude/local/design layout: slugOf(<project>) from the AS-TYPED path.
 */
export function indexFileFor(designDir: string, env: Partial<NodeJS.ProcessEnv> = process.env, home: string = os.homedir()): string {
  const scope = scopeOfDesignDir(designDir, env, home)
  if (scope === 'user') return path.join(home, '.claude', '3-pillars', 'design', USER_INDEX_FILE)
  if (scope === 'project') return path.join(corpusIdentity(designDir), PROJECT_INDEX_FILE)
  // scopeOfDesignDir classified on the realpath, so look in the as-typed path first (DD14: never realpath for the
  // slug) and only fall back to the realpath when the as-typed spelling hides the layout behind a symlink.
  const found = localLayout(path.resolve(designDir)) ?? localLayout(corpusIdentity(designDir))
  if (!found) throw new Error(`not a LOCAL corpus layout: ${designDir}`)
  const slugDir = found.slugDir ?? localSlugDir(found.projectDir, env, home)
  return path.join(slugDir, 'design', LOCAL_INDEX_FILE)
}

/**
 * The Claude Code project slug of a directory path: every non-alphanumeric character becomes a dash, no
 * collapsing, no realpath (DD14). It matches the slug the LOCAL wikimem already uses, so the LOCAL index sits
 * beside `memory/`. Feed it the AS-TYPED path: `~/Code` is a symlink, so the realpath yields a slug dir that does not exist.
 */
export function slugOf(p: string): string {
  return p.replace(/[^A-Za-z0-9]/g, '-')
}

/**
 * The ONE derivation of a project's LOCAL slug folder <home>/.claude/projects/<slug> (DD14, card box 44): slugOf of the
 * AS-TYPED project path (typedProjectDir). WHY one function: the LOCAL index must sit beside the LOCAL wikimem `memory/`,
 * so every caller that names this folder must slug the same input the same way; a second inline copy drifts.
 * WHY home defaults to env.HOME: a caller that passes a fake env (a test, a hook run for another user) must never read the
 * real HOME through os.homedir(); the env it handed in is the only source of truth for the home of the slug folder.
 */
export function localSlugDir(projectDir: string, env: Partial<NodeJS.ProcessEnv> = process.env, home: string = env.HOME ?? os.homedir()): string {
  return path.join(home, '.claude', 'projects', slugOf(typedProjectDir(projectDir, env)))
}

/**
 * The project path the in-tree LOCAL layout slugs (DD14: CLAUDE_PROJECT_DIR as typed, never process.cwd()).
 * WHY: a cwd-started run finds its design root from process.cwd(), which is a kernel realpath, so a session opened via
 * a symlinked spelling (~/Code -> /Volumes/...) would slug the realpath, while Claude Code and the janitor's LOCAL
 * memory (memory_scopes.py project_slug, fed by CLAUDE_PROJECT_DIR) slug the spelling the session was opened with;
 * measured 2026-11-03: the LOCAL index path named -private-tmp-... for a session opened as /tmp/.... So when
 * CLAUDE_PROJECT_DIR names the same directory (equal realpaths) its as-typed spelling wins; any other value, or a stale
 * one (ENOENT/ENOTDIR), leaves the path as found; any other resolve error is rethrown.
 */
export function typedProjectDir(found: string, env: Partial<NodeJS.ProcessEnv>): string {
  const typed = env.CLAUDE_PROJECT_DIR
  if (!typed) return found
  const t = path.resolve(typed)
  try {
    return fs.realpathSync(t) === fs.realpathSync(found) ? t : found
  } catch (err) {
    // WHY only these two codes: they mean CLAUDE_PROJECT_DIR is stale (a removed folder, or a path through a file), which
    // is a legal "not this project" answer, so the path stays as found. Any other error (EACCES, ELOOP, EIO...) means the
    // comparison could not be made at all; guessing "not the same" would silently pick a different slug folder, so fail fast.
    const code = (err as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') return found
    throw err
  }
}

/** Same two LOCAL layouts, in the same precedence, as scopeOfDesignDir in kinds.ts. */
export function localLayout(p: string): { slugDir?: string; projectDir: string } | null {
  const segs = p.split(path.sep)
  for (let i = 0; i + 3 <= segs.length; i++) {
    if (segs[i] === '.claude' && segs[i + 1] === 'local' && segs[i + 2] === 'design') return { projectDir: segs.slice(0, i).join(path.sep) || path.sep }
    if (segs[i] === '.claude' && segs[i + 1] === 'projects' && segs[i + 3] === 'design') return { slugDir: segs.slice(0, i + 3).join(path.sep), projectDir: '' }
  }
  return null
}
