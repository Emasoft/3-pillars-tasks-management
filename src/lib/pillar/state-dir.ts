/**
 * The one resolver for the pillar index directory (TRDD-G8X0AJ8X, plan DD2/DD4).
 *
 * WHY per scope: the USER directive is that the indexes are independent of ai-maestro, so there is no
 * shared host-wide directory, no ~/.aimaestro rung and no environment override. A PROJECT corpus keeps its
 * index inside its own project (<project>/.claude/local/pillar-index) and the USER corpus under
 * ~/.claude/3-pillars/pillar-index. The index is a rebuildable cache and is never committed (openIndex
 * drops a `*` .gitignore into the directory); the cards are the truth.
 *
 * The CLI, the verifier and the reaper all resolve through this one function, so a corpus's index can
 * never be split across two directories. CLAUDE_PLUGIN_DATA is deliberately NOT a rung: its value depends
 * on how the tool was launched, so the same corpus would get a different index depending on the launcher.
 *
 * No @/ imports: plain Node scripts load this file as well as the Next bundle. Creates nothing;
 * the caller creates the directory when it opens an index.
 */
import os from 'os'
import path from 'path'
import { corpusIdentity } from '../corpus-identity'
import { scopeOfDesignDir } from './kinds'

/**
 * Resolve the index directory of the corpus at `designDir` (a resolved corpus root).
 *  user    -> <home>/.claude/3-pillars/pillar-index
 *  project -> <project root>/.claude/local/pillar-index  (the project root is the parent of the design dir)
 *  local   -> <home>/.claude/projects/<slug>/pillar-index, the sibling of the LOCAL wikimem `memory/` and of
 *             the LOCAL `design/` (DD2/DD14). Slug layout: the slug is taken from the path as given. In-tree
 *             <project>/.claude/local/design layout: slugOf(<project>) from the AS-TYPED path.
 */
export function pillarIndexDirFor(designDir: string, env: Partial<NodeJS.ProcessEnv> = process.env, home: string = os.homedir()): string {
  const scope = scopeOfDesignDir(designDir, env, home)
  if (scope === 'user') return path.join(home, '.claude', '3-pillars', 'pillar-index')
  if (scope === 'project') return path.join(path.dirname(corpusIdentity(designDir)), '.claude', 'local', 'pillar-index')
  // scopeOfDesignDir classified on the realpath, so look in the as-typed path first (DD14: never realpath for the
  // slug) and only fall back to the realpath when the as-typed spelling hides the layout behind a symlink.
  const found = localLayout(path.resolve(designDir)) ?? localLayout(corpusIdentity(designDir))
  if (!found) throw new Error(`not a LOCAL corpus layout: ${designDir}`)
  return found.slugDir ? path.join(found.slugDir, 'pillar-index') : path.join(home, '.claude', 'projects', slugOf(found.projectDir), 'pillar-index')
}

/**
 * The Claude Code project slug of a directory path: every non-alphanumeric character becomes a dash, no
 * collapsing, no realpath (DD14). It matches the slug the LOCAL wikimem already uses, so the LOCAL index sits
 * beside `memory/`. Feed it the AS-TYPED path: `~/Code` is a symlink, so the realpath yields a slug dir that does not exist.
 */
export function slugOf(p: string): string {
  return p.replace(/[^A-Za-z0-9]/g, '-')
}

/** Same two LOCAL layouts, in the same precedence, as scopeOfDesignDir in kinds.ts. */
function localLayout(p: string): { slugDir?: string; projectDir: string } | null {
  const segs = p.split(path.sep)
  for (let i = 0; i + 3 <= segs.length; i++) {
    if (segs[i] === '.claude' && segs[i + 1] === 'local' && segs[i + 2] === 'design') return { projectDir: segs.slice(0, i).join(path.sep) || path.sep }
    if (segs[i] === '.claude' && segs[i + 1] === 'projects' && segs[i + 3] === 'design') return { slugDir: segs.slice(0, i + 3).join(path.sep), projectDir: '' }
  }
  return null
}
