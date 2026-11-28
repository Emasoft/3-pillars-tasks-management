// TRDD-VPOJB06N: lint flags a rule whose letter does not match the section it sits in (G under SILVER, S under GOLDEN).
// TRDD-YTMZIMXM: a CRLF spec file gets the same frontmatter status: finding as its LF twin (frontmatterEnd missed the '---\r' fence).
// Runs the BUILT CLI (bin/lib/*.mjs) under a fake HOME, on a scratch corpus. The PRRD is made by `init`, then edited in the test.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const BIN = { prrdgrep: path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs'), specgrep: path.join(ROOT, 'bin', 'lib', 'specgrep.mjs') }
let T, DD

const GOLDEN_H = '## 🥇 GOLDEN — set by the USER (immutable to any agent)'
const SILVER_H = '## 🥈 SILVER — revisable without USER approval'

function run(tool, args) {
  return spawnSync(NODE, [BIN[tool], '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
}
const prrd = (...a) => run('prrdgrep', a)
const PRRD = () => path.join(DD, 'requirements', 'PRRD.md')
const read = () => fs.readFileSync(PRRD(), 'utf8')
const put = (body) => fs.writeFileSync(PRRD(), body)

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'prrd-letter-section-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(DD, { recursive: true })
  fs.mkdirSync(path.join(DD, 'specs'), { recursive: true })
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('lint names a G rule declared under the SILVER heading with its id, letter and section, exit 1', () => {
  assert.equal(prrd('init', '--scope', 'project').status, 0)
  put(read().replace(SILVER_H, `${SILVER_H}\n\n- **G1.1** — golden one`))
  const r = prrd('lint')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /rule G1\.1 carries letter G but sits under the SILVER section/)
})

test('lint names an S rule declared under the GOLDEN heading with its id, letter and section, exit 1', () => {
  assert.equal(prrd('init', '--scope', 'project').status, 0)
  put(read().replace(GOLDEN_H, `${GOLDEN_H}\n\n- **S2.1** — silver two`))
  const r = prrd('lint')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /rule S2\.1 carries letter S but sits under the GOLDEN section/)
})

test('lint stays clean on a PRRD whose G rules sit under GOLDEN and whose S rules sit under SILVER', () => {
  assert.equal(prrd('init', '--scope', 'project').status, 0)
  put(read()
    .replace(GOLDEN_H, `${GOLDEN_H}\n\n- **G1.1** — golden one`)
    .replace(SILVER_H, `${SILVER_H}\n\n- **S2.1** — silver two`))
  const r = prrd('lint')
  assert.equal(r.status, 0, r.stdout + r.stderr)
})

// The same spec on a LF file and on its CRLF twin: the status: line sits at line 2 in both, and both must yield the same finding.
const SPEC_LF = '---\nstatus: backburner\n---\n\n# Probe spec\n\n`PROBE-01` clause text\n'
function lintSpec(content) {
  fs.writeFileSync(path.join(DD, 'specs', 'probe.md'), content)
  return run('specgrep', ['lint'])
}

test('a spec with status: backburner in LF gets the frontmatter status finding, exit 1', () => {
  const r = lintSpec(SPEC_LF)
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /probe\.md:2 .*status: may not hold the pipeline value "backburner"/)
})

test('a CRLF twin of that spec gets the same status finding as its LF twin, same stdout', () => {
  const lf = lintSpec(SPEC_LF)
  const crlf = lintSpec(SPEC_LF.replace(/\n/g, '\r\n'))
  assert.equal(crlf.status, lf.status, crlf.stdout + crlf.stderr)
  assert.equal(crlf.stdout, lf.stdout)
})
