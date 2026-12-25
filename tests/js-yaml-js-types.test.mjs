// TRDD-P0F9IGRW: the shipped bundles carry no js-yaml !!js type (CPV 5.30.0 flags the `new Function` of js-yaml 3.15.2
// type/js/function.js, RC-125/RC-126). scripts/build-options.mjs routes the three type/js/* requires to the refusing
// stubs scripts/js-yaml-js-*.cjs. This test pins the stubs' behaviour under js-yaml's own Schema and the built bundles' text.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(path.join(ROOT, 'package.json'))
const BUNDLES = ['trddgrep', 'prrdgrep', 'specgrep', 'kanbangrep', 'card-graph']
const NAMES = ['function', 'regexp', 'undefined']
const stubs = NAMES.map((n) => require(path.join(ROOT, 'scripts', `js-yaml-js-${n}.cjs`)))

test('each stub keeps the upstream tag and refuses every value', () => {
  stubs.forEach((stub, i) => {
    assert.equal(stub.tag, `tag:yaml.org,2002:js/${NAMES[i]}`)
    assert.equal(stub.resolve('anything'), false)
    assert.equal(stub.resolve(null), false)
  })
})

test('js-yaml refuses a document that carries an explicit !!js tag', () => {
  const yaml = require('js-yaml')
  const schema = new yaml.Schema({ include: [yaml.DEFAULT_SAFE_SCHEMA], explicit: stubs })
  assert.throws(() => yaml.load('!!js/function "function(){return 1}"', { schema }), /cannot resolve a node with !<tag:yaml.org,2002:js\/function>/)
  assert.throws(() => yaml.load('!!js/regexp /a/', { schema }), /cannot resolve a node with !<tag:yaml.org,2002:js\/regexp>/)
  assert.throws(() => yaml.load('!!js/undefined ""', { schema }), /cannot resolve a node with !<tag:yaml.org,2002:js\/undefined>/)
})

test('no bundle contains new Function( or a js-yaml type/js input', () => {
  for (const name of BUNDLES) {
    const text = fs.readFileSync(path.join(ROOT, 'bin', 'lib', `${name}.mjs`), 'utf8')
    assert.ok(!/new Function\s*\(/.test(text), `bin/lib/${name}.mjs contains new Function(`)
    assert.ok(!text.includes('node_modules/js-yaml/lib/js-yaml/type/js/'), `bin/lib/${name}.mjs contains a js-yaml type/js input`)
  }
})
