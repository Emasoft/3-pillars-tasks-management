// TRDD-DZRRWNRH: the three 3-pillars rules and their references are shipped from rules/ by this plugin's
// installer (next increment), which substitutes {{3P_DATA_DIR}} and prepends its own marker line. WHY these checks: a
// shipped file carrying the janitor's provenance marker or rule-stamp would be overwritten or removed by the janitor's
// installer, the janitor's INERT callout would switch a rule off on every host without the janitor, and a FULL
// REFERENCE pointer naming a file this plugin does not ship, or an unknown {{...}} token, would leave a dead path.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const RULES = path.join(ROOT, 'rules')
const REFS = path.join(RULES, 'references')
const FILES = [
  'prrd-design-rules.md',
  'trdd-design-tasks.md',
  'universal-kanban.md',
  'references/prrd-design-rules-full.md',
  'references/trdd-design-tasks-full.md',
  'references/universal-kanban-3p300-columns.md',
]
const read = (rel) => fs.readFileSync(path.join(RULES, rel), 'utf8')

test('the six rule and reference files exist and are non-empty', () => {
  for (const rel of FILES) {
    const file = path.join(RULES, rel)
    assert.ok(fs.existsSync(file), `missing: rules/${rel}`)
    assert.ok(fs.statSync(file).size > 0, `empty: rules/${rel}`)
  }
})

test('no file carries the janitor marker, the janitor rule-stamp or the INERT callout', () => {
  const forbidden = ['ai-maestro-janitor:installed-rule', 'ai-maestro-janitor:rule-stamp', 'INERT unless the janitor is active', 'CONDITIONAL on the janitor being active', 'ai-maestro-janitor-ai-maestro-plugins/rules-reference/']
  for (const rel of FILES) {
    const text = read(rel)
    for (const s of forbidden) assert.ok(!text.includes(s), `rules/${rel} contains "${s}"`)
  }
})

test('every {{3P_DATA_DIR}}/rules-reference/<file> pointer names a file shipped in rules/references/', () => {
  let pointers = 0
  for (const rel of FILES) {
    for (const m of read(rel).matchAll(/\{\{3P_DATA_DIR\}\}\/rules-reference\/([^\s`'")]+)/g)) {
      pointers++
      assert.ok(fs.existsSync(path.join(REFS, m[1])), `rules/${rel} points at ${m[1]}, absent from rules/references/`)
    }
  }
  // The three rules each carry one pointer; zero would mean the regex silently stopped matching.
  assert.ok(pointers >= 3, `expected at least 3 reference pointers, found ${pointers}`)
})

test('no {{...}} token other than {{3P_DATA_DIR}} appears', () => {
  for (const rel of FILES) {
    for (const m of read(rel).matchAll(/\{\{([^}]*)\}\}/g)) {
      assert.equal(m[1], '3P_DATA_DIR', `rules/${rel} holds an unknown token {{${m[1]}}}`)
    }
  }
})
