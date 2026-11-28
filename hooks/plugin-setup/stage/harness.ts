// The hooks module of the plugin-setup I/O tests (hooks/plugin-setup/stage/io-tests.ts, TRDD-P0F9IGRW increment 5b).
// Only the hooks.json of a test stage lists it: it stands where hooks/index.ts calls the setup from increment 5d on, at
// session.start, build first and then deps, both switched on. Each report becomes ui.log lines the tests read:
// "<function>: <outcome>", then the report's lines. 5d removes it, with this stage folder.
//
// WHY a module of its own and not an inline plugin of the test: the kit rebuilds an inline plugin's register from its
// source, so a register that calls an imported function fails there ("helper is not defined", measured 2026-11-28).
import type { Register } from 'claude-code'

import { loadSetup, runBuild, runDeps } from '../register'

export const register: Register = (on) => {
  on('session.start', async ($, e, next) => {
    const loaded = await loadSetup($)
    if (!loaded.ok) $.ui.log(loaded.line)
    else {
      // WHY each function by its name: the host loads a module only when it can follow every function $ is passed to,
      // so a loop over the two functions ("run($, ...)") does not load.
      const reports = [await runBuild($, loaded.ctx, true), await runDeps($, loaded.ctx, true)]
      for (const report of reports) {
        $.ui.log(`${report.fn}: ${report.outcome}`)
        for (const line of report.lines) $.ui.log(line)
      }
    }
    return next(e)
  })
}
