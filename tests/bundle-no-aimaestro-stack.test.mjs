// TRDD-TJ5EON8O, guard: the ai-maestro authority stack must stay OUT of the shipped bundle. The archive verb used to
// reach it through one dynamic import (lib/trdd-verb-decision.ts) and that pulled agent-registry, governance,
// team-registry, host-keys, key-rotation, signed-ledger and their imports into dist/trddgrep.mjs — modules that write
// under ~/.aimaestro on their own. This test bundles from SOURCE each time it runs, so re-introducing any edge from
// trddgrep.mjs into that stack fails here instead of shipping silently.
//
// session-secret.ts is the ONE deliberate survivor: trdd-identity.ts needs it to validate an AID_AUTH token, and that
// resolution is what the CLI still does (to refuse an unset-identity write). It imports nothing that touches state.
//
// The esbuild options come from scripts/build-options.mjs — the SAME object scripts/build.mjs builds with. That shared
// import is the point: a copy of the options here would drift on the next `define`/`external`, and this guard would
// then go green while measuring a bundle nobody ships.
//
// No Node 22-26 => FAIL loudly, like every other test in this suite.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
// The library bundle's name (TRDD-N5LFRS19 step 2) comes from the one definition, not a second spelling here.
import { library as LIBRARY } from '../scripts/build-options.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()

/** Modules of the ai-maestro harness that must never reach a pillar bundle. `src/lib/<name>.ts`. */
const FORBIDDEN = [
  'agent-registry', 'authorization', 'governance', 'team-registry', 'host-keys', 'key-rotation',
  'session-auth', 'security-config', 'hosts-config', 'governance-sync', 'signed-ledger',
  'aid-ledger-authority', 'amp-inbox-writer', 'user-registry',
  // src/lib/argon2.ts is this repo's wrapper around the `argon2` package; it is in the same authority area and must
  // not ship either. The package itself is checked separately because it lives under node_modules.
  'argon2',
]
/** Bare npm packages of the same stack, matched on their node_modules path rather than on `src/lib/`. */
const FORBIDDEN_PACKAGES = ['argon2']
/** The one module of that area a bundle MAY carry, and why. */
const ALLOWED = 'session-secret'
/** The three CLI bundles this test requires the probe to produce (plus LIBRARY below). */
const TOOLS = ['trddgrep', 'prrdgrep', 'specgrep']

test('no pillar bundle reaches the ai-maestro authority stack', () => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts', 'build-options.mjs')),
    'scripts/build-options.mjs is gone — the build and this guard must share one options object')

  // The probe runs esbuild with the REAL build options, write:false so nothing lands in dist/.
  const probe = `
    import { build } from 'esbuild'
    import { readFileSync } from 'node:fs'
    import { buildOptions, libraryBuildOptions, root } from './scripts/build-options.mjs'
    const version = JSON.parse(readFileSync(root + '/.claude-plugin/plugin.json', 'utf8')).version
    // Two builds, as scripts/build.mjs does: a fourth entry would move the CLI outputs under dist/scripts/.
    const out = {}
    for (const options of [buildOptions({ version, write: false }), libraryBuildOptions({ version, write: false })]) {
      const r = await build({ ...options, metafile: true })
      for (const [file, o] of Object.entries(r.metafile?.outputs ?? {})) out[file] = Object.keys(o.inputs ?? {})
    }
    console.log(JSON.stringify(out))
  `
  const r = spawnSync(NODE, ['--input-type=module', '-e', probe], { cwd: ROOT, encoding: 'utf8' })
  assert.equal(r.status, 0, `the esbuild probe failed: ${r.stderr}`)
  const outputs = JSON.parse(r.stdout.trim().split('\n').pop())

  // Guard the guard: an empty or partial outputs map makes every assertion below vacuously true, and a build that
  // silently produces nothing is exactly the state this test must not bless.
  const produced = Object.keys(outputs).map((f) => path.basename(f)).sort()
  assert.deepEqual(produced, [...TOOLS, LIBRARY].map((t) => `${t}.mjs`).sort(),
    `the probe did not produce all four bundles: ${JSON.stringify(Object.keys(outputs))}`)

  for (const [file, inputs] of Object.entries(outputs)) {
    const name = path.basename(file)
    const found = FORBIDDEN.filter((m) => inputs.some((p) => p.endsWith(`/lib/${m}.ts`)))
    assert.deepEqual(found, [], `${name} bundles the ai-maestro authority stack: ${found.join(', ')}`)
    const pkgs = FORBIDDEN_PACKAGES.filter((m) => inputs.some((p) => p.includes(`node_modules/${m}/`)))
    assert.deepEqual(pkgs, [], `${name} bundles the ai-maestro crypto package: ${pkgs.join(', ')}`)
    // session-secret.ts is the ONE exception, and only trddgrep may carry it: trdd-identity.ts needs it to validate an
    // AID_AUTH token. A pillar that gains it without needing it is a new edge into harness code.
    if (inputs.some((p) => p.endsWith(`/lib/${ALLOWED}.ts`))) {
      assert.equal(name, 'trddgrep.mjs', `${name} carries ${ALLOWED}.ts — only trddgrep resolves an AID_AUTH token`)
    }
  }
})