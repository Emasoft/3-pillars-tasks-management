// The one resolver of real paths of this plugin's mods (TRDD-7AKJPQI0). The drafts wiring and the handoffs wiring each
// held a copy of it; both import this one now. It is a module of its own, not a function of ./mod-manager/files.ts:
// that file is kept as its source mod has it (port card TRDD-SODNXZNY).
import type { EngineInterface } from 'claude-code'

/**
 * Where `path` lands, every link followed. Rejects when it cannot be resolved, so the save that asked fails loudly.
 * A save resolves the home folder, the session root and the repository root all through this one call, in both mods,
 * and it must stay so: draftsFolder and handoffsFolder compare two resolved paths as exact text to tell the home
 * folder from a project, so both sides of that comparison have to come from the same resolver, or a difference in
 * spelling alone would pass the home folder as a project. Two copies of this function could drift apart.
 */
export async function realPathOf($: EngineInterface, path: string): Promise<string> {
  const real = (await $.fs.stat(path, { resolve: true })).realPath
  if (real === undefined) throw new Error(`${path} cannot be resolved to a real path`)
  return real
}
