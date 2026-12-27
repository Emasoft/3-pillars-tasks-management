// The session around the plugin-setup I/O tests (plugin-setup-io.test.ts, plugin-setup-rules-io.test.ts), now that
// hooks/index.ts runs the setup (TRDD-P0F9IGRW increment 5d). Each test file keeps its own world of files and commands;
// this adds what every session start through index.ts needs: answers for the calls the plugin's other mods make at the
// start (the store, the commands and tools they register), the setup's switches in the store, the ui.log lines
// split into the ones the tests assert and the frame each run adds, and a start that drives the mock clock until the
// setup, started on a timer, has ended. Shared by the two files, so neither copies the other's answers.
import { expect, type MockClock } from 'claude-code/testing'

import { cleanMasked } from '../debug-log/logic'
import { envelopeOf } from '../switches/logic'
import { GIVE_UP_MS } from './slow'

// The test runtime has the host's setTimeout; the hooks tsconfig names no Node or DOM library, so it is declared here.
declare const setTimeout: (handler: () => void, ms: number) => unknown

/** One ui.log line and where it went: `debug` for the debug log alone, `transcript` (the kit's answer when the mod names no sink) for the transcript. */
export type Said = { text: string; to: string }

export type SetupHost = {
  clock: MockClock
  env: Record<string, string | undefined>
  /** The setup functions stored as switched off, by switch id (plugin-setup.bundles, .shims, .rules, .path, .deps). */
  off: Set<string>
  /** Every ui.log line of the session, in order, with its sink. */
  said: Said[]
  /** Every ui.log line but the frame: what the tests assert. */
  logs: string[]
  /** The frame lines, in order. */
  frame: string[]
  /** The lines of kanban-live's timer, apart from `said` and `logs`: how many fire depends on how far a run moved the clock. */
  ticks: string[]
}

/** The last line of every setup run (hooks/plugin-setup/start.ts), written out here. */
export const DONE_LINE = 'plugin-setup: done'

/**
 * Registers the answers. `frame` is the lines every run of this file adds around what the file tests: the outcome of
 * each function the file switches off, and the end line. They go to `frame`, so each `logs` assertion of the file stays
 * as the file wrote it; one test of each file asserts the whole run, frame and sinks included (`said`).
 */
export function answerSetupHost(on: any, w: SetupHost, frame: readonly string[]): void {
  on('ui.log', ($: any, e: any) => {
    const text = String(e.text)
    // WHY apart: kanban-live's timer ticks every 3 s of the mock clock, and untilDone moves that clock a second per round
    // while a run has not ended, so how many ticks fire depends on the load of the machine (one such line failed "stops
    // before the lock" once). These files test the setup, not that timer: its lines are in `ticks` alone.
    if (text.startsWith('kanban-live:')) {
      w.ticks.push(text)
      return { value: undefined }
    }
    w.said.push({ text, to: String(e.to) })
    if (frame.includes(text)) w.frame.push(text)
    else w.logs.push(text)
    return { value: undefined }
  })
  // A switch the test stored as off reads as off; every other key is unset, so each switch is its default.
  on('store.get', async ($: any, e: any) => {
    const key = String(e.key)
    const id = key.startsWith('switch.') ? key.slice('switch.'.length) : ''
    return { value: w.off.has(id) ? await envelopeOf(key, false, 1) : undefined }
  })
  on('store.set', () => ({ value: undefined }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', ($: any, e: any) => ({ value: { command: e.name } }))
  on('tool.register', ($: any, e: any) => ({ value: { tool: `mcp__3-pillars-tasks-management__${e.name}` } }))
  on('session.id', () => ({ value: 'sess-1' }))
  on('session.root', () => ({ value: '/work' }))
  on('session.repo', () => ({ value: null }))
}

/**
 * Runs a setup that has started to its end: settle() runs it while each step waits on a $ call the test answers; a step
 * that sleeps on the clock (a session waiting for the install lock) is moved on a second at a time. The run has ended
 * when it has logged its end line once more than `before`, the count of end lines before its start.
 *
 * WHY a real-time pause and a real-time bound, not a count of clock moves (TRDD-P0F9IGRW 5d, one failure in four runs on
 * a loaded machine): the shims and rules hash file bytes with crypto.subtle, which is no $ call, so settle() can return
 * while that hash still runs. A loop bounded by 400 clock moves then ran out in real time before the run ended, and the
 * end line came too late. Each round now gives such work a moment of real time before the clock moves; the bound is
 * GIVE_UP_MS of real time, under the watch of the test (SLOW). WHY it is its own function (TRDD-F4POR8CA): the row of
 * plugin-setup-io.test.ts that starts the session itself and then waited on one settle() failed the same way, once in
 * four runs on a loaded machine (nothing at all was logged when that settle() returned; which wait it missed was not
 * found), so it waits here too.
 */
export async function untilDone(w: SetupHost, before: number): Promise<void> {
  const ends = (): number => w.said.filter((line) => line.text === DONE_LINE).length
  const deadline = Date.now() + GIVE_UP_MS
  while (ends() === before && Date.now() < deadline) {
    await w.clock.settle()
    if (ends() !== before) break
    await new Promise<void>((resolve) => setTimeout(resolve, 5))
    if (ends() !== before) break
    await w.clock.advance(1000)
  }
  expect(ends()).toBe(before + 1)
}

/** Starts an interactive session and runs the setup to its end (untilDone): the setup starts on a zero-delay timer, so the start returns first. */
export async function fire($: any, w: SetupHost): Promise<void> {
  const before = w.said.filter((line) => line.text === DONE_LINE).length
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await untilDone(w, before)
}

/**
 * What the setup's lines look like once index.ts has logged them, from the way each file writes them: an outcome
 * ("bundles: none") as "plugin-setup: bundles: none", a detail line as "plugin-setup: detail: ...", and every line masked as
 * the debug log masks it, with the home folder the session start read (HOME, else USERPROFILE, as homeFolder of
 * hooks/mod-manager/files.ts reads them). WHY the debug log's own mask and not a written-out ~: the plugin root of a
 * test is the folder the kit runs in, and a line that names it is masked by the rules for any home folder (a root under
 * /home/runner on a CI runner reads /home/<user>), so only the mask itself knows its shown form. The mask is tested in
 * debug-log.test.ts.
 */
export function seen<T extends string | readonly string[]>(w: SetupHost, lines: T): T {
  const home = w.env.HOME || w.env.USERPROFILE || undefined
  const one = (line: string): string =>
    cleanMasked(line.replace(/^(bundles|shims|rules|path|deps): /, 'plugin-setup: $1: ').replace(/^detail: /, 'plugin-setup: detail: '), home)
  return (typeof lines === 'string' ? one(lines) : lines.map(one)) as T
}
