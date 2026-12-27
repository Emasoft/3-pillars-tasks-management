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

const GOLDEN_H = "## 🥇 GOLDEN — orders of the USER, changed only on the USER's order"
const SILVER_H = '## 🥈 SILVER — derived safeguards, revisable without USER approval'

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
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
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
    .replace(SILVER_H, `${SILVER_H}\n\n- **S2.1** — silver two`)
    .replace('highest-rule-number: 0', 'highest-rule-number: 2')) // hand-written rules do not raise it (TRDD-YYIJ5MIF)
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

// TRDD-KYEO4W2C: behind a byte order mark the opening fence was not seen, so neither lint nor edit checked status:.
test('a spec that begins with a byte order mark has its status checked like any other, by lint and by edit', () => {
  const spec = path.join(DD, 'specs', 'probe.md')
  for (const head of ['', String.fromCodePoint(0xfeff)]) {
    const found = lintSpec(head + SPEC_LF)
    assert.equal(found.status, 1, found.stdout + found.stderr)
    assert.match(found.stdout, /probe\.md:2 .*status: may not hold the pipeline value "backburner"/)
    const good = head + SPEC_LF.replace('backburner', 'normative')
    fs.writeFileSync(spec, good)
    const r = run('specgrep', ['edit', 'PROBE-01', '--at-line', '2', '--expect', 'status: normative', '--replace', 'status: backburner'])
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stdout + r.stderr, /pipeline value "backburner"/)
    assert.equal(fs.readFileSync(spec, 'utf8'), good)
  }
})

// TRDD-N5I3BT2M: add placed a rule under any `## ` heading naming GOLDEN or SILVER while lint knew only the two constants.
test('TRDD-N5I3BT2M: a hand-written tier heading is the section for add and for lint', () => {
  assert.equal(prrd('init', '--scope', 'project').status, 0)
  // The silver heading also says "golden": the first of the two words names the tier.
  put(read().replace(GOLDEN_H, '## Golden rules').replace(SILVER_H, '## Silver rules that support the golden rules'))
  assert.equal(prrd('add', 'silver', 'one').status, 0)
  assert.match(read(), /## Silver rules that support the golden rules\n\n- \*\*S1\.1\*\* — one/)
  assert.equal(prrd('lint').status, 0, prrd('lint').stdout)
  put(read().replace('## Golden rules', '## Golden rules\n\n- **S2.1** — two'))
  assert.match(prrd('lint').stdout, /rule S2\.1 carries letter S but sits under the GOLDEN section/)
})

test('TRDD-N5I3BT2M: a tier heading inside a fenced block is none, for add and for lint', () => {
  assert.equal(prrd('init', '--scope', 'project').status, 0)
  put(read().replace(GOLDEN_H, `${GOLDEN_H}\n\n\`\`\`markdown\n${SILVER_H}\n\`\`\``))
  assert.equal(prrd('add', 'golden', 'one', '--user').status, 0)
  const after = read()
  assert.ok(after.indexOf('- **G1.1**') < after.lastIndexOf(SILVER_H), after)
  const r = prrd('lint')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  // A whole quoted anatomy: its rules belong to the headings quoted with them, not to the section around the fence.
  put(`${after.replace('highest-rule-number: 1', 'highest-rule-number: 9')}\n\`\`\`markdown\n${GOLDEN_H}\n\n- **G8.1** — quoted\n\n${SILVER_H}\n\n- **S9.1** — quoted\n\`\`\`\n`)
  assert.equal(prrd('lint').status, 0, prrd('lint').stdout)
})

// TRDD-IAS6HK53: every PRRD written before the new wording carries these two headings.
test('TRDD-IAS6HK53: a PRRD with the earlier tier headings is still checked section by section', () => {
  assert.equal(prrd('init', '--scope', 'project').status, 0)
  put(read()
    .replace(GOLDEN_H, '## 🥇 GOLDEN — set by the USER (immutable to any agent)\n\n- **S1.1** — silver one')
    .replace(SILVER_H, '## 🥈 SILVER — revisable without USER approval\n\n- **G2.1** — golden two'))
  const r = prrd('lint')
  assert.match(r.stdout, /rule S1\.1 carries letter S but sits under the GOLDEN section/)
  assert.match(r.stdout, /rule G2\.1 carries letter G but sits under the SILVER section/)
})
