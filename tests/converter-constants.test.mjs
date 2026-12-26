// TRDD-YY7YU7IW: hooks/requirements-converter/logic.ts restates one key and two patterns of src/lib/pillar/kinds.ts, because a
// hooks module cannot import from src/. If one side changed alone, the converter would write a key that prrdgrep does not
// read, or judge a rule id or a metadata block otherwise. This bundles both files and compares them.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSync } from 'esbuild'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

/** The module, with the names it keeps to itself exported too, so that the test compares what runs and not its text. */
async function load(file, ...kept) {
  const at = path.join(ROOT, file)
  const contents = `${fs.readFileSync(at, 'utf8')}\nexport { ${kept.join(', ')} }\n`
  const { outputFiles } = buildSync({ stdin: { contents, resolveDir: path.dirname(at), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node' })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}
const hook = await load('hooks/requirements-converter/logic.ts', 'endsWithBraceGroup')
const kinds = await load('src/lib/pillar/kinds.ts')

test('the converter writes the key that prrdgrep add reads', () => {
  assert.equal(hook.SOURCE_DRAFT_KEY, kinds.PRRD_META_SOURCE_KEY)
})

test('the converter takes the rule ids that prrdgrep declares, up to 9 digits a part', () => {
  const declared = (id) => kinds.PRRD_DECLARATION_RE.test(`- **${id}** — text`)
  for (const id of ['G1.1', 'S7.12', 'G123456789.987654321', 'X1.1', 'g1.1', 'G1', 'G1.', 'G.1', 'G1.1.1', 'G1.1 ', '']) {
    assert.equal(hook.isRuleId(id), declared(id), JSON.stringify(id))
  }
  // The one difference, on purpose: an id goes out as a name of at most 64 characters, so its length has a limit there.
  assert.deepEqual([hook.isRuleId('G1234567890.1'), declared('G1234567890.1')], [false, true])
})

test('the converter sees a trailing group in braces where prrdgrep sees one', () => {
  for (const text of ['a rule {created:2026}', 'a rule {}', 'a {b} rule', 'a rule {a} {b}', 'a rule {{a}', 'a rule {a}}', 'a rule {a', 'a rule }', 'a rule', '{', '}']) {
    assert.equal(hook.endsWithBraceGroup(text), kinds.PRRD_META_TRAILING_GROUP_RE.test(text), text)
  }
})
