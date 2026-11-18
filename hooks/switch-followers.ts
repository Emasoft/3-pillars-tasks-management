// What follows a switch write beyond the store, called by the registry (./switches/register.ts) after each write. In
// the source plugin this file names each switch that governs a timer. The functions ported here (the requirements-drafts
// row button, save command, picker and debug log) run no timer, so nothing follows a write (port card TRDD-SODNXZNY).
// The two switches of the handoffs mod (TRDD-0AL0B4Z0) govern no timer either: its hook reads them at each compaction.
// A switch added later that governs a timer is named here, with its mod's function called by name: a hooks module may
// pass $ only to a function declared at the top level of its own files, so the registry holds no callbacks.
import type { EngineInterface } from 'claude-code'

export function followSwitch($: EngineInterface, id: string, on: boolean): void {}
