// The hooks module of the shims and rules I/O tests (hooks/plugin-setup/stage/rules-io-tests.ts, TRDD-P0F9IGRW
// increment 5c). Only the hooks.json of a test stage lists it: it stands where hooks/index.ts calls the shims and rules
// from increment 5d on, at session.start, both switched on unless the test env PLUGIN_SETUP_TEST_FUNCTIONS names others.
// Each report becomes ui.log lines the tests read: "<function>: <outcome>", the report's lines, then each detail line
// after "detail: ". 5d removes it, with this stage folder.
//
// WHY a module of its own and not an inline plugin of the test: the kit rebuilds an inline plugin's register from its
// source, so a register that calls an imported function fails there (stage/harness.ts, measured 2026-11-28).
import type { Register } from 'claude-code'

import { loadSetup } from '../register'
import { runShimsAndRules } from '../rules-io'

export const register: Register = (on) => {
  on('session.start', async ($, e, next) => {
    const loaded = await loadSetup($)
    // WHY an env name: a test switches the functions through it (a comma list of shims and rules; empty for none), as 5d
    // will through the switches; unset, both are on.
    const chosen = ((await $.env.get('PLUGIN_SETUP_TEST_FUNCTIONS')) ?? 'shims,rules').split(',')
    if (!loaded.ok) $.ui.log(loaded.line)
    else
      for (const report of await runShimsAndRules($, loaded.ctx, { shims: chosen.includes('shims'), rules: chosen.includes('rules') })) {
        $.ui.log(`${report.fn}: ${report.outcome}`)
        for (const line of report.lines) $.ui.log(line)
        for (const line of report.detail) $.ui.log(`detail: ${line}`)
      }
    return next(e)
  })
}
