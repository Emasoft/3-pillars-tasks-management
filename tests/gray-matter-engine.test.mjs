// TRDD-P0F9IGRW: the shipped bundles carry no `eval` (CPV 5.30.0 strict flags one in a shipped binary). The build routes
// gray-matter's lib/engines.js to scripts/gray-matter-engines.cjs, whose javascript engine throws. This test runs the BUILT
// trddgrep on a card whose fence is `---js` and proves the block is neither run nor accepted, and that no bundle text
// contains an `eval(` call. tests/frontmatter-no-exec.test.mjs covers the wider fence matrix; this one pins the build step.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const BUNDLES = ['trddgrep', 'prrdgrep', 'specgrep', 'kanbangrep', 'card-graph']
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()

test('a ---js card is refused and its code never runs', () => {
  assert.ok(NODE, 'no Node 22-26 found: this test must not be skipped')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gray-matter-engine-'))
  try {
    const dd = path.join(tmp, 'proj', 'design')
    fs.mkdirSync(path.join(dd, 'tasks'), { recursive: true })
    const marker = path.join(tmp, 'marker')
    const body = `require('fs').writeFileSync(${JSON.stringify(marker)}, 'ran'), { "trdd-id": "EVAL0001", "title": "probe", "column": "todo", "task-type": "security" }`
    const file = path.join(dd, 'tasks', 'TRDD-20261128_100000+0100-EVAL0001-probe.md')
    fs.writeFileSync(file, ['---js', body, '---', '', '# TRDD-EVAL0001 probe', ''].join('\n'))
    const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs'), '--design-dir', dd, 'lint'], {
      encoding: 'utf8',
      env: { ...process.env, HOME: tmp, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
    })
    assert.equal(r.error, undefined, `spawn failed: ${r.error}`)
    assert.notEqual(r.status, 0, `lint passed on a ---js card\n${r.stdout}${r.stderr}`)
    assert.match(r.stdout + r.stderr, /names a language/, `no fence refusal\n${r.stdout}${r.stderr}`)
    assert.equal(fs.existsSync(marker), false, 'the js front matter RAN')
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('no bundle contains an eval( call', () => {
  for (const name of BUNDLES) {
    const text = fs.readFileSync(path.join(ROOT, 'bin', 'lib', `${name}.mjs`), 'utf8')
    assert.ok(!/\beval\s*\(/.test(text), `bin/lib/${name}.mjs contains an eval( call`)
  }
})
