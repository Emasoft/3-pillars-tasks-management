// The plugin's one hooks module. hooks.json lists only this file; it owns the only
// session.start hook and starts each mod in its own try/catch, so one failing mod
// cannot keep the others from starting. The debug-log start runs first, so every line
// after it is masked with this session's home folder (TRDD-RWD5PW76); the switches
// start runs next, so every mod after it reads migrated switches (TRDD-5IK59SQ2); kanban-live (TRDD-RT5X9GDC) then only
// sets its timer;
// requirements-drafts starts next (port card TRDD-SODNXZNY), and plugin-setup (TRDD-P0F9IGRW) last: on a timer in an
// interactive session, so the prompt never waits on it, and awaited in one that is not. The handoffs mod
// (TRDD-0AL0B4Z0) starts nothing: it only registers its session.compact hook and its switches, below.
import type { Register } from 'claude-code'

import { logEvent, maskedLog, startDebugLog } from './debug-log/register'
import { registerDesignGuard } from './design-guard/register'
import { registerHandoffs } from './handoffs/register'
import { observeSentMessage, registerRequirementsDrafts, sentMessageFailed, startRequirementsDrafts } from './requirements-drafts/register'
import { registerRequirementsConverter, startRequirementsConverter } from './requirements-converter/register'
import { registerSwitches, startSwitches } from './switches/register'
import { endKanbanLive, registerKanbanLive, startKanbanLive } from './kanban-live/register'
import { registerPermissionMode, startPermissionMode } from './permission-mode/register'
import { registerPluginSetup, startPluginSetup } from './plugin-setup/start'

export const register: Register = (on, options) => {
  on('session.start', async ($, e, next) => {
    // Every start failure is masked (PRRD G60.1): an error message can carry a path or a token. A mod wired to the
    // debug log (TRDD-RWD5PW76) also adds the line to its own file while its debug-log switch is on.
    try {
      await startDebugLog($)
    } catch (error) {
      maskedLog($, `mods-debug-log: start failed: ${String(error)}`)
    }
    // Next: it signs what an older release kept, so every mod after it reads migrated switches (TRDD-5IK59SQ2).
    try {
      await startSwitches($)
    } catch (error) {
      maskedLog($, `mods-switches: start failed: ${String(error)}`)
    }
    // kanban-live (TRDD-RT5X9GDC) only sets its timer here, awaiting nothing: a start that awaited folder listings
    // stalled in a probe. Its ticks read its switch, so it starts after startSwitches.
    try {
      startKanbanLive($)
    } catch (error) {
      logEvent($, 'kanban-live', `kanban-live: start failed: ${String(error)}`)
    }
    try {
      await startRequirementsDrafts($)
    } catch (error) {
      logEvent($, 'requirements-drafts', `requirements-drafts: start failed: ${String(error)}`)
    }
    // requirements-converter (TRDD-WYTB5TM5): its command, and the resume of the drafts that wait on a timer while its
    // auto function is on (off by default). It reads its switches, so it starts after startSwitches.
    try {
      await startRequirementsConverter($)
    } catch (error) {
      logEvent($, 'requirements-converter', `requirements-converter: start failed: ${String(error)}`)
    }
    // permission-mode (TRDD-DWX70ZX6) registers its set_mode tool here, while its switch is on.
    try {
      await startPermissionMode($)
    } catch (error) {
      logEvent($, 'permission-mode', `permission-mode: start failed: ${String(error)}`)
    }
    // plugin-setup (TRDD-P0F9IGRW 5d) last: it reads its switches, so it starts after startSwitches. An interactive session
    // gets it on a timer, so its prompt never waits on a build or an npm install; a session that is not interactive (-p,
    // the SDK) waits for it here, so it is not cut when the turn ends (hooks/plugin-setup/start.ts says why).
    try {
      await startPluginSetup($, e.isInteractive)
    } catch (error) {
      logEvent($, 'plugin-setup', `plugin-setup: start failed: ${String(error)}`)
    }
    return next(e)
  })
  registerSwitches(on)
  registerRequirementsDrafts(on)
  // requirements-converter (TRDD-WYTB5TM5): its switches (off by default) and its /requirements-convert command; a save of
  // the drafts mod calls it (draftSaved), so it adds no prompt.submit observer.
  registerRequirementsConverter(on)
  // handoffs (TRDD-0AL0B4Z0): one session.compact hook that saves a handoff before a compaction. It registers no
  // command and no tool, so it has no step in the session.start hook above; its two switches are defined here.
  registerHandoffs(on)
  // permission-mode (TRDD-DWX70ZX6): the set_mode tool and the marker-gated mode switches. Its allowedModes come from the
  // manifest's userConfig, which only the person sets (/config), so the plugin's options are passed on here.
  registerPermissionMode(on, options)
  // plugin-setup (TRDD-P0F9IGRW 5d): its five functions (bundles, shims, rules, path, deps, in the order they run) and its
  // debug log, as switches; its start is in session.start.
  registerPluginSetup()
  // design-guard (TRDD-SIADVR8L): refuses a subagent's write in a design folder (tool.call), and notes which agents may
  // write there as they start (agent.spawn) and which subagent runs are under way (turn.start, turn.complete).
  registerDesignGuard(on)
  // kanban-live (TRDD-RT5X9GDC): its switches; its timer starts in session.start and its bye is in session.end, below.
  registerKanbanLive()

  // The observer of a sent message, in this module's one prompt.submit hook: the engine refuses a module with two plain
  // hooks on one event, so a mod added later that observes it joins this hook, in a try of its own. The hook passes the
  // prompt on exactly once, whatever the observer did. The hook's 10 s budget counts only its own time, not its $ calls
  // or next (types, HookBudget), so an observer's hung $ call holds the prompt: the observer makes only short $ calls.
  on('prompt.submit', async ($, e, next) => {
    try {
      await observeSentMessage($, e, next.origin.plugin)
    } catch (error) {
      sentMessageFailed($, error)
    }
    return next(e)
  }).catch(async ($, e, next) => {
    // A failure beneath this hook, after it passed the prompt on, is not this hook's: next is replay-safe here (types,
    // Caught), so next(e) settles as that call did and runs nothing beneath again, and the prompt went on exactly once
    // (ruling 8 as amended). Measured in the kit with the engine's own answer beneath throwing: it ran once. A plugin's
    // hook beneath that throws is skipped by the engine, so next resolves and this .catch does not run. Logging the
    // failure as this hook's would also claim the prompt passed on when it did not.
    if (next.called) return next(e)
    // This hook failed before passing the prompt on (its budget ran out, or an observer's failure line threw): it cannot
    // tell which observer was running without a record the engine does not document, so it names none (D1b delta, H).
    maskedLog($, `prompt.submit observers: the hook failed: ${next.error.message || next.error.kind}; the prompt passed on`)
    return next(e)
  })

  // This module's one session.end hook: the engine refuses a module with two plain hooks on one event, so a mod added
  // later that acts at the end joins this hook, in a try of its own. The whole end chain shares one short bound (types,
  // SessionEndInput), so each step here is held short and the session always ends with next(e).
  on('session.end', async ($, e, next) => {
    // kanban-live (TRDD-RT5X9GDC): a bye to the kanban helper, at most 1 s and half of the bound left, reading nothing.
    try {
      await endKanbanLive($, e.sessionId, e.reason, next.budget.remainingMs)
    } catch (error) {
      logEvent($, 'kanban-live', `kanban-live: the bye at the session end failed: ${String(error)}`, { to: 'debug' })
    }
    return next(e)
  })
}
