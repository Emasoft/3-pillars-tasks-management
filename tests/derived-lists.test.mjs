// TRDD-Z995O7MF: `set npt`, `set eht` and `set derived-trdds` over every kind of child, every place it can stand in, and every way to add it
// or take it out. Judged with the real lint, in process: no accepted set leaves a finding that nobody can clear, and nobody is stuck.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'derived-lists-'))
after(() => fs.rmSync(T, { recursive: true, force: true }))
async function lib(name) {
  const outfile = path.join(T, `${name}.mjs`)
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', `${name}.ts`)], outfile, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: 'import{createRequire as __cr}from "module";const require=__cr(import.meta.url);' },
  })
  return import(pathToFileURL(outfile).href)
}
process.env.HOME = T
const { setTrddField } = await lib('trdd-store')
const { lintCorpus } = await lib('trdd-doctor')

const DD = path.join(T, 'proj', 'design')
for (const z of ['tasks', 'proposals', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
const [P, C] = ['PPPP0001', 'CCCC0002']
const ISO = '2026-12-23T12:00:00+0100'
const fileOf = (id, zone) => path.join(DD, zone, `TRDD-20261220_120000+0100-${id}-p.md`)
function card(id, zone, column, extra) {
  for (const z of ['tasks', 'archived']) fs.rmSync(fileOf(id, z), { force: true })
  fs.writeFileSync(fileOf(id, zone), [
    '---', `trdd-id: ${id}`, 'title: p', `column: ${column}`, `status: ${zone === 'archived' ? 'archived' : 'tasked'}`, `created: ${ISO}`, `updated: ${ISO}`,
    'current-owner: user', 'created-by: user', 'assignee: user', 'task-type: feature', 'min-approval-requirement: none', ...extra,
    '---', '', '# p', '', '## Acceptance', '', '- [x] a', '', '## Approval log', '', '',
  ].join('\n'))
}
const LISTS = ['npt', 'eht', 'derived-trdds']
const has = (lists, name) => lists.includes(name)
const read = () => fs.readFileSync(fileOf(P, 'tasks'), 'utf8')
const placed = () => LISTS.filter((l) => new RegExp(`^${l}: .*${C}`, 'm').test(read()))
const findings = () => new Set(lintCorpus(DD).findings.map((f) => f.rule).filter((r) => /^(GRAPH|DERIVED)-/.test(r)))
const set = async (list, inside) => (await setTrddField(DD, P, list, inside ? `[TRDD-${C}]` : '[]', { iso: ISO })).ok

const CHILDREN = [['tasks', 'todo'], ['tasks', 'complete'], ['archived', 'complete'], ['archived', 'cancelled'], ['archived', 'superseded'], ['archived', 'failed'], ['archived', 'dev']]
  .flatMap(([zone, column]) => [[], ['derived: true'], ['derived: true', 'derived-kind: npt'], ['derived: true', 'derived-kind: eht']].map((flags) => ({ zone, column, flags })))
const PLACES = [[], ['npt'], ['eht'], ['npt', 'eht'], ['derived-trdds'], ['npt', 'derived-trdds'], ['eht', 'derived-trdds'], LISTS]
function family({ zone, column, flags }, place) {
  card(C, zone, column, [`parent-trdd: ${P}`, ...flags])
  card(P, 'tasks', 'todo', [...place.map((l) => `${l}: [TRDD-${C}]`), ...(has(place, 'npt') ? [`depends-on: [TRDD-${C}]`] : [])])
}

test('no accepted set drops a child that must stay, or puts a frozen one where lint complains about it for good', async () => {
  let [accepted, refused] = [0, 0]
  for (const child of CHILDREN) {
    const frozen = child.zone === 'archived' || child.column === 'complete'
    const mayLeave = child.zone === 'archived' && (!child.flags.length || child.column !== 'complete')
    for (const place of PLACES) {
      for (const list of LISTS) {
        for (const inside of [true, false]) {
          family(child, place)
          const what = `${child.zone}/${child.column} ${child.flags.join()} in [${place}]: ${list} ${inside ? 'with' : 'without'}`
          const [before, text] = [findings(), read()]
          if (!(await set(list, inside))) {
            refused++
            assert.equal(read(), text, `${what}: a refused set changed the file`)
            continue
          }
          accepted++
          const [now, found] = [placed(), findings()]
          if (!mayLeave) {
            if (has(place, 'npt') || has(place, 'eht')) assert.ok(has(now, 'npt') || has(now, 'eht'), `${what}: dropped from both lists`)
            if (has(place, 'derived-trdds')) assert.ok(has(now, 'derived-trdds'), `${what}: dropped from derived-trdds`)
          }
          if (frozen && !before.has('GRAPH-KIND-MISMATCH')) assert.ok(!found.has('GRAPH-KIND-MISMATCH'), `${what}: a mismatch that nobody can clear`)
        }
      }
    }
  }
  assert.equal(accepted + refused, CHILDREN.length * PLACES.length * LISTS.length * 2)
  assert.ok(refused > 100, `${refused} refused: the rule is gone`)
})

test('a child that may leave can always leave, from every place', async () => {
  for (const child of CHILDREN.filter((c) => c.zone === 'archived' && (!c.flags.length || c.column !== 'complete'))) {
    for (const place of PLACES) {
      family(child, place)
      // Whatever is refused first may pass once the other list is empty.
      for (let round = 0; round < 3; round++) for (const list of LISTS) await set(list, false)
      assert.deepEqual(placed(), [], `${child.zone}/${child.column} ${child.flags.join()} from [${place}]`)
    }
  }
})

test('an open child can go from one list to the other, and a listed one can always be named again', async () => {
  for (const [kind, other] of [['npt', 'eht'], ['eht', 'npt']]) {
    for (const flags of [[], ['derived: true'], ['derived: true', `derived-kind: ${kind}`]]) {
      family({ zone: 'tasks', column: 'todo', flags }, [kind, 'derived-trdds'])
      assert.ok(await set(other, true))
      assert.ok(await set(kind, false))
      assert.deepEqual(placed(), LISTS.filter((l) => l === other || l === 'derived-trdds'))
    }
  }
  for (const child of CHILDREN) {
    for (const kind of ['npt', 'eht']) {
      family(child, [kind, 'derived-trdds'])
      const text = read()
      for (const list of [kind, 'derived-trdds']) assert.ok(await set(list, true), `${child.zone}/${child.column} ${child.flags.join()}: ${list} set to what it holds`)
      assert.deepEqual([placed().sort(), text.length > 0], [[kind, 'derived-trdds'].sort(), true])
    }
  }
})
