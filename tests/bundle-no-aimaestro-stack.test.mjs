// TRDD-TJ5EON8O, guard: the ai-maestro authority stack must stay OUT of the shipped bundle. The archive verb used to
// reach it through one dynamic import (lib/trdd-verb-decision.ts) and that pulled agent-registry, governance,
// team-registry, host-keys, key-rotation, signed-ledger and their imports into dist/trddgrep.mjs — modules that write
// under ~/.aimaestro on their own. This test bundles from SOURCE each time it runs, so re-introducing any edge from
// trddgrep.mjs into that stack fails here instead of shipping silently.
//
// session-secret.ts is the ONE deliberate survivor: trdd-identity.ts needs it to validate an AID_AUTH token, and that
// resolution is what the CLI still does (to refuse an unset-identity write). It imports nothing that touches state.
//
// No Node 22-26 => FAIL loudly, like every other test in this suite.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()

/** Modules of the ai-maestro harness that must never reach a pillar bundle. */
const FORBIDDEN = [
  'agent-registry', 'authorization', 'governance', 'team-registry', 'host-keys', 'key-rotation',
  'session-auth', 'security-config', 'hosts-config', 'governance-sync', 'signed-ledger',
  'aid-ledger-authority', 'amp-inbox-writer', 'user-registry', 'argon2',
]
/** The one module of that area a bundle MAY carry, and why. */
const ALLOWED = 'session-secret'

test('no pillar bundle reaches the ai-maestro authority stack', () => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  // The probe runs esbuild from this test, exactly as scripts/build.mjs does — same options, write:false.
  const probe = `
    import { build } from 'esbuild'
    const r = await build({
      entryPoints: ['trddgrep', 'prrdgrep', 'specgrep'].map((t) => 'src/scripts/' + t + '.mjs'),
      outdir: '/tmp/3p-bundle-guard', outExtension: { '.js': '.mjs' },
      tsconfig: 'tsconfig.json', bundle: true, format: 'esm', platform: 'node',
      target: 'node22', external: ['better-sqlite3'], metafile: true, write: false, logLevel: 'silent',
    })
    const out = {}
    for (const [file, o] of Object.entries(r.metafile.outputs)) out[file] = Object.keys(o.inputs)
    console.log(JSON.stringify(out))
  `
  const r = spawnSync(NODE, ['--input-type=module', '-e', probe], { cwd: ROOT, encoding: 'utf8' })
  assert.equal(r.status, 0, `the esbuild probe failed: ${r.stderr}`)
  const outputs = JSON.parse(r.stdout.trim().split('\n').pop())

  for (const [file, inputs] of Object.entries(outputs)) {
    const found = FORBIDDEN.filter((m) => inputs.some((p) => p.endsWith(`/lib/${m}.ts`)))
    assert.deepEqual(found, [], `${path.basename(file)} bundles the ai-maestro authority stack: ${found.join(', ')}`)
    // A reminder that the ALLOWED module is still the only exception: if a future change removes it too, this
    // assertion stays true and costs nothing; if something else creeps in beside it, the line above fails first.
    // The bundle is trddgrep.mjs, not .js — the outExtension in scripts/build.mjs is '.js': '.mjs'.
    assert.ok(!inputs.some((p) => p.endsWith(`/lib/${ALLOWED}.ts`)) || path.basename(file) === 'trddgrep.mjs',
      `${path.basename(file)} should not carry ${ALLOWED}.ts — only trddgrep resolves an AID_AUTH token`)
  }
})
