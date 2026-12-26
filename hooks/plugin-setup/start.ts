// plugin-setup wiring, increment 5d (TRDD-P0F9IGRW Plan v2 item 3): the session start of the setup mod. hooks/index.ts
// calls registerPluginSetup when the module loads and startPluginSetup at session.start. It replaces the SessionStart
// scripts ensure-deps.sh and install-rules.sh: the check of the tool bundles (register.ts runBundles), the tool shims and
// the rules (rules-io.ts runShimsAndRules) and the extra dependencies (register.ts runDeps), each behind a switch of its
// own (PRRD G58.1), with its lines for the person and its detail lines for the debug log (PRRD G59.1, G60.1). It adds the
// path function (register.ts runPath, TRDD-20HF9816), which puts the shim folder first on PATH.
import type { EngineInterface } from 'claude-code'

import { debugLogSwitch } from '../debug-log/logic'
import { logEvent } from '../debug-log/register'
import type { SwitchDef } from '../switches/logic'
import { defineSwitches, isOn } from '../switches/register'
import { MOD } from './logic'
import { loadSetup, runBundles, runDeps, runPath, why, type SetupReport } from './register'
import { runShimsAndRules } from './rules-io'

// WHY not plugin-setup.build any more (TRDD-0IKZJBOO): the function builds nothing now, it names a bundle that is missing.
// Nobody who had switched the build off is asked anything: this one only prints a line, and only on a damaged install. The
// value stored under the old id is no longer read.
export const BUNDLES = `${MOD}.bundles`
export const SHIMS = `${MOD}.shims`
export const RULES = `${MOD}.rules`
export const DEPS = `${MOD}.deps`
export const PATH = `${MOD}.path`
/** The last debug line of every run, whatever it did: the debug log and the tests read the end of a run from it. */
export const DONE = `${MOD}: done`

// WHY on by default (B3): each replaces a SessionStart script that ran at every start of every session.
const SWITCHES: readonly SwitchDef[] = [
  { id: BUNDLES, mod: MOD, label: 'Name a tool bundle missing from bin/lib', defaultOn: true },
  { id: SHIMS, mod: MOD, label: 'Write and remove the tool shims in the data folder', defaultOn: true },
  { id: RULES, mod: MOD, label: 'Install and update the 3-pillars rules', defaultOn: true },
  { id: DEPS, mod: MOD, label: 'Install the extra dependencies in the data folder', defaultOn: true },
  // WHY on by default (TRDD-20HF9816, GitHub issue 53): a bare trddgrep, prrdgrep or specgrep otherwise runs whatever
  // copy comes first on PATH, which on a machine with the AI Maestro launcher is not this plugin's.
  { id: PATH, mod: MOD, label: 'Run the tools of this plugin when their bare name is typed', defaultOn: true },
  debugLogSwitch(MOD),
]

/** Called by hooks/index.ts when the module loads: the switches pane and the switches tool list these functions. */
export function registerPluginSetup(): void {
  defineSwitches(SWITCHES)
}

// One run at a time in this module. WHY: one module serves every session of its process, and session.start fires again
// at a /clear or a resume; a second run started while the first holds the install lock would wait for it up to the lock's
// wait time and then say the install was busy, though nothing is wrong. Two processes keep out of each other by the locks.
let running = false

/**
 * Called by hooks/index.ts at session.start, which awaits it. An interactive session gets the setup on a timer, and the
 * start returns at once; a session that is not interactive (claude -p, the SDK) gets it awaited, and the start returns
 * when it is done. The coordinator ruled this branch (TRDD-P0F9IGRW 5d, option 1).
 */
export async function startPluginSetup($: EngineInterface, interactive: boolean): Promise<void> {
  if (running) {
    logEvent($, MOD, `${MOD}: a setup run started by an earlier session start of this process is still going; this start runs none`, { to: 'debug' })
    return
  }
  running = true
  // WHY the branch. An npm install can take minutes, and work that outlives one event runs on a timer
  // started from session.start, whose callback runs outside any event (mods API chapter "Run and control background
  // work"), so an interactive prompt never waits on it. But such work is cut when the session ends first: measured on
  // Claude Code 2.1.332, a -p session ends with its turn and waits only for the mods API calls in flight at that moment,
  // and an interactive one ends at /exit. With the setup on a timer, a -p start whose model reply came back at once (A1,
  // A4) was cut before it finished: the first left three shims, one of three references and the rules lock, the second
  // wrote nothing; with an 8 s reply (A3) the whole setup finished 3.7 s after the launch. A cut inside deps leaves the
  // install lock, which later starts wait on until it is stale. So a session with no person at the prompt waits here, as
  // the SessionStart scripts this mod replaced made it wait before the first prompt: no regression for -p and the SDK.
  // Time spent awaiting mods API calls does not count against the 10 s hook budget, and the setup's own work between
  // them is small (evidence: reports_dev/mods-expert-developer-agent/20261128_172000+0100-p0f9-inc5d-evidence/live-cut).
  // $.clock.sleep is the one call that does count (TRDD-NE28T28O), so here the wait for the install lock another session
  // holds is held to 5 s; on the timer it is the whole deps.lock.waitMs (AWAITED_LOCK_WAIT_MS in logic.ts says why).
  if (interactive) $.clock.after(0, () => runSetup($, true))
  else await runSetup($, false)
}

/**
 * Reads the five switches, then runs the functions that are on, in order, and logs each report. Never rejects.
 * interactive: true when it runs from the timer of an interactive start, false inside the start hook (runDeps).
 */
async function runSetup($: EngineInterface, interactive: boolean): Promise<void> {
  try {
    // Read at every run, never kept: a switch turned off in any session holds from the next start.
    const bundles = await isOn($, BUNDLES)
    const shims = await isOn($, SHIMS)
    const rules = await isOn($, RULES)
    const deps = await isOn($, DEPS)
    const path = await isOn($, PATH)
    if (!bundles && !shims && !rules && !deps) {
      // WHY path does not count here (TRDD-20HF9816): it puts the folder of the shims on PATH, so with the shims off it
      // has nothing to do, and the run still loads nothing.
      logEvent($, MOD, path ? `${MOD}: every function is switched off but path, which needs the shims` : `${MOD}: every function is switched off`, { to: 'debug' })
      return
    }
    const loaded = await loadSetup($)
    if (!loaded.ok) {
      logEvent($, MOD, loaded.line)
      return
    }
    const { ctx } = loaded
    // WHY this order: the bundles first, so a missing one is named before the shims that lead to its launcher; the shims
    // and the rules next, as install-rules.sh ran beside ensure-deps.sh, so after an update the shims and rules are current
    // within a second instead of after an npm install of a minute or more; path right after them (TRDD-20HF9816), so the
    // folder the shims function wrote goes first on PATH before the extra dependencies, which may take minutes; the extra
    // dependencies last. Each function is called by its own name: the host loads a module only when it can follow every
    // function $ is passed to.
    logReport($, await runBundles($, ctx, bundles))
    const [shimsReport, rulesReport] = await runShimsAndRules($, ctx, { shims, rules })
    logReport($, shimsReport)
    logReport($, rulesReport)
    logReport($, await runPath($, ctx, path, shimsReport))
    logReport($, await runDeps($, ctx, deps, interactive))
  } catch (error) {
    logEvent($, MOD, `${MOD}: the setup failed: ${why(error)}`)
  } finally {
    running = false
    logEvent($, MOD, DONE, { to: 'debug' })
  }
}

/**
 * One function's report: its outcome and its detail lines to the debug log alone, its lines to the person (the
 * transcript); every line masked, and added to the mod's own file while its debug-log switch is on (logEvent).
 */
function logReport($: EngineInterface, report: SetupReport): void {
  logEvent($, MOD, `${MOD}: ${report.fn}: ${report.outcome}`, { to: 'debug' })
  for (const line of report.lines) logEvent($, MOD, line)
  for (const line of report.detail) logEvent($, MOD, `${MOD}: detail: ${line}`, { to: 'debug' })
}
