// TRDD-2VX3AEHD: the command reader of the design guard reads every shell command before it runs, so a long one must not hold it up.
// Judged here and not in hooks/tests, because Node has a processor clock: the time of the wall says how busy the machine is. The same texts
// are read in hooks/tests/design-guard-logic.test.ts, in the runtime of the mod.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'design-guard-speed-'))
after(() => fs.rmSync(T, { recursive: true, force: true }))
const outfile = path.join(T, 'logic.mjs')
buildSync({ entryPoints: [path.join(ROOT, 'hooks', 'design-guard', 'logic.ts')], outfile, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent' })
const { readCommand } = await import(pathToFileURL(outfile).href)

/** Processor milliseconds. Load can only add to them, so the fastest of a few rounds says how much work it is. */
function work(texts, rounds = 10) {
  let fastest = Infinity
  for (let round = 0; round < rounds; round++) {
    const before = process.cpuUsage()
    for (const text of texts) readCommand(text)
    const { user, system } = process.cpuUsage(before)
    fastest = Math.min(fastest, (user + system) / 1000)
  }
  return fastest
}

const LONG = {
  'command substitutions, one in another': (n) => '$('.repeat(100 * n),
  'groups of braces': (n) => '{a,b}'.repeat(10 * n),
  'one path of many folders': (n) => `rm ${'a/'.repeat(5_000 * n)}`,
  'many commands': (n) => 'echo x > a; '.repeat(1_000 * n),
  // TRDD-F3A04NRW point 6: the dots that end a word were cut with /[.:!?]+$/, which tried every start of a long run of them.
  'a run of dots before a letter': (n) => `ls x${'.'.repeat(5_000 * n)}a`,
}

test('long commands are read in little work', () => {
  // About 28 ms on 2026-12-24, 25 to 75 in 180 single readings at a load average of 160.
  const ms = work(Object.values(LONG).map((text) => text(4)))
  assert.ok(ms < 150, `${ms} ms of processor time`)
})

for (const [name, text] of Object.entries(LONG)) {
  test(`16 times the text takes about 16 times the work: ${name}`, () => {
    // 256 for a quadratic reader. The limit is the middle, 16 to the power 1.5: a reading may be off by a factor of 4 to either side. With 4 times
    // the text it was a factor of 2, and a runner of GitHub went over it (8.2 and 9.5 of 8, 2026-12-24, TRDD-HNBZOTR4).
    // Below 1 ms the clock says nothing, so both sizes get as many copies as that takes.
    const copies = (n) => Array(Math.max(1, Math.ceil(5 / Math.max(work([text(2)]), 0.01)))).fill(text(n))
    // The long text is read for long enough that three rounds do.
    const ratio = work(copies(32), 3) / work(copies(2))
    assert.ok(ratio < 64, `t(16n) / t(n) = ${ratio.toFixed(1)}`)
  })
}
