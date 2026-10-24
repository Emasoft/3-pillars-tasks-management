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
 *  local   -> throws: the LOCAL location is pending (TRDD-G8X0AJ8X LOCAL branch on hold; LOCAL cards live in
 *             ~/.claude/projects/<slug>/design and the slug choice is undecided). Callers either catch and
 *             answer from the walk, or fail loudly; there is deliberately no fallback to a shared directory.
 */
export function pillarIndexDirFor(designDir: string, env: Partial<NodeJS.ProcessEnv> = process.env, home: string = os.homedir()): string {
  const scope = scopeOfDesignDir(designDir, env, home)
  if (scope === 'user') return path.join(home, '.claude', '3-pillars', 'pillar-index')
  if (scope === 'project') return path.join(path.dirname(corpusIdentity(designDir)), '.claude', 'local', 'pillar-index')
  throw new Error(`the LOCAL index location is pending (TRDD-G8X0AJ8X LOCAL branch is on hold; LOCAL cards live in the ~/.claude/projects/<slug>/design directory): ${designDir}`)
}
