// TRDD-Z995O7MF: `set npt`, `set eht` and `set derived-trdds` over every kind of child, every place it can stand in, and every way to add it
// or take it out. Judged with the real lint, in process: no accepted set leaves a finding that nobody can clear, no refused one would have been
// harmless, and nobody is stuck.
// NOT tried here: several children at once, a finished parent, a child in proposals/, and a child or a parent in LOCAL scope.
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
const { setTrddField, advanceColumn, archiveTrdd } = await lib('trdd-store')
const { lintCorpus, fixCorpus } = await lib('trdd-doctor')

const [P, C] = ['PPPP0001', 'CCCC0002']
const ISO = '2026-12-23T12:00:00+0100'
const LISTS = ['npt', 'eht', 'derived-trdds']
const has = (lists, name) => lists.includes(name)

let corpora = 0
/** A corpus of its own with one parent and one child. A case is mostly waiting for the disk, so the tests run many corpora side by side. */
function corpus() {
  const DD = path.join(T, `proj${++corpora}`, 'design')
  for (const z of ['tasks', 'proposals', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
  const fileOf = (id, zone) => path.join(DD, zone, `TRDD-20261220_120000+0100-${id}-p.md`)
  const card = (id, zone, column, extra) => {
    for (const z of ['tasks', 'archived']) fs.rmSync(fileOf(id, z), { force: true })
    fs.writeFileSync(fileOf(id, zone), [
      '---', `trdd-id: ${id}`, 'title: p', `column: ${column}`, `status: ${zone === 'archived' ? 'archived' : 'tasked'}`, `created: ${ISO}`, `updated: ${ISO}`,
      'current-owner: user', 'created-by: user', 'assignee: user', 'task-type: feature', 'min-approval-requirement: none', ...extra,
      '---', '', '# p', '', '## Acceptance', '', '- [x] a', '', '## Approval log', '', '',
    ].join('\n'))
  }
  const read = () => fs.readFileSync(fileOf(P, 'tasks'), 'utf8')
  const parent = (place) => card(P, 'tasks', 'todo', [...place.map((l) => `${l}: [TRDD-${C}]`), ...(has(place, 'npt') ? [`depends-on: [TRDD-${C}]`] : [])])
  return {
    DD, read, parent, card,
    placed: () => LISTS.filter((l) => new RegExp(`^${l}: .*${C}`, 'm').test(read())),
    findings: () => new Set(lintCorpus(DD).findings.map((f) => f.rule).filter((r) => /^(GRAPH|DERIVED)-/.test(r))),
    set: async (list, inside) => (await setTrddField(DD, P, list, inside ? `[TRDD-${C}]` : '[]', { iso: ISO })).ok,
    family({ zone, column, flags }, place) {
      card(C, zone, column, [`parent-trdd: ${P}`, ...flags])
      parent(place)
    },
  }
}
const sideBySide = (cases, run) => Promise.all(cases.map((c) => run(corpus(), c)))

const FLAGS = [[], ['derived: true'], ['derived: true', 'derived-kind: npt'], ['derived: true', 'derived-kind: eht']]
// Archived and never completed is one state to every rule here, whatever the column says: each set of flags is tried with another of these.
const UNDELIVERED = ['cancelled', 'superseded', 'failed', 'dev']
const CHILDREN = FLAGS.flatMap((flags, i) => [['tasks', 'todo'], ['tasks', 'complete'], ['archived', 'complete'], ['archived', UNDELIVERED[i]]]
  .map(([zone, column]) => ({ zone, column, flags })))
const PLACES = [[], ['npt'], ['eht'], ['npt', 'eht'], ['derived-trdds'], ['npt', 'derived-trdds'], ['eht', 'derived-trdds'], LISTS]
/** The lists after a set, had it been accepted: a child in npt or eht is in derived-trdds too, and one that is only there goes into eht. */
function wanted(place, list, inside) {
  const lists = new Set(place)
  if (!inside) lists.delete(list)
  else if (list !== 'derived-trdds') lists.add(list).add('derived-trdds')
  else if (!lists.has('npt') && !lists.has('eht')) lists.add('eht').add(list)
  else lists.add(list)
  return LISTS.filter((l) => lists.has(l))
}
/** What is wrong with the lists `now` that was not wrong with `was`, in words, or ''. `rules` are the findings of lint that count. */
function harm(mayLeave, frozen, was, now, before, found, rules) {
  if (!mayLeave) {
    if ((has(was, 'npt') || has(was, 'eht')) && !has(now, 'npt') && !has(now, 'eht')) return 'dropped from both lists'
    if (has(was, 'derived-trdds') && !has(now, 'derived-trdds')) return 'dropped from derived-trdds'
  }
  if (has(was, 'derived-trdds') && has(now, 'npt') && !has(now, 'derived-trdds')) return 'still in npt, and not in derived-trdds any more (3P-FLD-608)'
  return frozen ? rules.filter((rule) => found.has(rule) && !before.has(rule)).join() : ''
}

test('no accepted set drops a child that must stay or puts a frozen one where lint complains for good, and no refused set would have been harmless', async () => {
  let [accepted, refused] = [0, 0]
  await sideBySide(CHILDREN, async ({ read, parent, placed, findings, set, family }, child) => {
    const frozen = child.zone === 'archived' || child.column === 'complete'
    const mayLeave = child.zone === 'archived' && (!child.flags.length || child.column !== 'complete')
    // The list that a frozen child can never belong to, because it says so itself.
    const never = frozen ? { npt: 'eht', eht: 'npt' }[/derived-kind: (npt|eht)/.exec(child.flags.join())?.[1]] : undefined
    for (const place of PLACES) {
      family(child, place)
      const before = findings()
      for (const list of LISTS) {
        for (const inside of [true, false]) {
          parent(place)
          const what = `${child.zone}/${child.column} ${child.flags.join()} in [${place}]: ${list} ${inside ? 'with' : 'without'}`
          const text = read()
          if (await set(list, inside)) {
            accepted++
            assert.equal(harm(mayLeave, frozen, place, placed(), before, findings(), ['GRAPH-KIND-MISMATCH']), '', `${what}: nobody can clear that`)
            assert.ok(has(place, never) || !has(placed(), never), `${what}: put in the list that it says it is not in`)
            continue
          }
          refused++
          assert.equal(read(), text, `${what}: a refused set changed the file`)
          parent(wanted(place, list, inside))
          // Also a finding that was there before, which this set would not have cleared, and that of a child in both lists, which only the
          // opposite of this set could clear.
          assert.notEqual(harm(mayLeave, frozen, place, placed(), new Set(), findings(), ['GRAPH-KIND-MISMATCH', 'GRAPH-TWO-PARENTS']), '', `${what}: refused for nothing`)
        }
      }
    }
  })
  assert.equal(accepted + refused, CHILDREN.length * PLACES.length * LISTS.length * 2)
  assert.ok(refused > 100, `${refused} refused: the rule is gone`)
})

test('a child that may leave can always leave, from every place', async () => {
  const free = CHILDREN.filter((c) => c.zone === 'archived' && (!c.flags.length || c.column !== 'complete'))
  await sideBySide(free, async ({ placed, findings, set, family }, child) => {
    for (const place of PLACES) {
      family(child, place)
      // Whatever is refused first may pass once the other list is empty.
      for (let round = 0; round < 3 && placed().length; round++) for (const list of LISTS) if (has(placed(), list)) await set(list, false)
      assert.deepEqual(placed(), [], `${child.zone}/${child.column} ${child.flags.join()} from [${place}]`)
    }
    // TRDD-QLJWGO0V: lint tells the parent to drop it, so it must not ask afterwards who lists it: nobody can edit the child.
    if (child.column !== 'complete') assert.deepEqual([...findings()], [], `${child.column} ${child.flags.join()}: dropped, and lint still complains`)
  })
})

test('a derived TRDD that no parent lists is still reported while it is open, finished, or archived as completed', () => {
  const { findings, family } = corpus()
  for (const [zone, column] of [['tasks', 'todo'], ['tasks', 'complete'], ['archived', 'complete']]) {
    family({ zone, column, flags: ['derived: true'] }, [])
    assert.ok(findings().has('GRAPH-UNCLAIMED'), `${zone}/${column}`)
  }
})

test('an open child can go from one list to the other, and a listed one can always be named again', async () => {
  const { placed, set, family } = corpus()
  for (const [kind, other] of [['npt', 'eht'], ['eht', 'npt']]) {
    for (const flags of [[], ['derived: true'], ['derived: true', `derived-kind: ${kind}`]]) {
      family({ zone: 'tasks', column: 'todo', flags }, [kind, 'derived-trdds'])
      assert.ok(await set(other, true))
      assert.ok(await set(kind, false))
      assert.deepEqual(placed(), LISTS.filter((l) => l === other || l === 'derived-trdds'))
    }
  }
  await sideBySide(CHILDREN, async ({ placed, set, family }, child) => {
    for (const kind of ['npt', 'eht']) {
      family(child, [kind, 'derived-trdds'])
      for (const list of [kind, 'derived-trdds']) assert.ok(await set(list, true), `${child.zone}/${child.column} ${child.flags.join()}: ${list} set to what it holds`)
      assert.deepEqual(placed().sort(), [kind, 'derived-trdds'].sort())
    }
  })
})

// TRDD-LESB9C8R: the lists may change while the child is open, and the child is finished later. Then nobody can correct it any more.
test('no way to finish or archive a derived TRDD leaves a wrong derived-kind or a missing derived on it, and the refusal says what to run', async () => {
  const opts = { approver: 'user', iso: ISO, reason: 'x' }
  const ways = {
    'complete in tasks': (DD) => advanceColumn(DD, C, 'complete', opts),
    cancelled: (DD) => archiveTrdd(DD, C, { ...opts, state: 'cancelled' }),
    'archived as it is': (DD) => archiveTrdd(DD, C, opts),
  }
  let refused = 0
  await sideBySide(Object.keys(ways).flatMap((way) => FLAGS.map((flags) => [way, flags])), async ({ DD, findings, family }, [way, flags]) => {
    for (const place of PLACES) {
      const what = `${way}: ${flags.join()} in [${place}]`
      family({ zone: 'tasks', column: 'human_review', flags: ['release-via: publish', ...flags] }, place)
      const done = await ways[way](DD)
      if (!done.ok) {
        refused++
        const [, kind] = /trddgrep(?:\.mjs)? set CCCC0002 derived-kind (npt|eht)`/.exec(done.error) ?? []
        assert.ok(kind || /DERIVED-FLAG-MISSING/.test(done.error), `${what}: ${done.error}`)
        if (!kind) continue
        assert.ok((await setTrddField(DD, C, 'derived-kind', kind, { iso: ISO })).ok, what)
        const again = await ways[way](DD)
        assert.ok(again.ok, `${what}, after the command of the refusal: ${again.error}`)
      }
      const found = findings()
      for (const rule of ['GRAPH-KIND-MISMATCH', 'DERIVED-FLAG-MISSING']) assert.ok(!found.has(rule), `${what}: ${rule} stays for good`)
    }
  })
  assert.ok(refused >= 18, `${refused} refused: the gate is gone`)
})

// TRDD-AQBQCTH8: the parent then had an error that only went away with the record of the child.
test('a TRDD that an open one lists in derived-trdds is not completed while it names no parent, and the refusal says what to run', async () => {
  const opts = { approver: 'user', iso: ISO, reason: 'x' }
  const cases = PLACES.flatMap((place) => ['tasks', 'archived'].flatMap((to) => FLAGS.slice(0, 2).map((flags) => [place, to, flags])))
  await sideBySide(cases, async ({ DD, card, parent, findings }, [place, to, flags]) => {
    const what = `[${place}] to ${to} with ${flags.join()}`
    const finish = () => (to === 'tasks' ? advanceColumn(DD, C, 'complete', opts) : archiveTrdd(DD, C, { ...opts, state: 'complete' }))
    parent(place)
    card(C, 'tasks', 'human_review', [...(to === 'tasks' ? ['release-via: publish'] : []), ...flags])
    const done = await finish()
    assert.equal(done.ok, !has(place, 'derived-trdds'), `${what}: ${done.error}`)
    if (done.ok) return
    assert.match(done.error, /TRDD-PPPP0001 lists it .* set CCCC0002 parent-trdd PPPP0001`, `[^`]* fix PPPP0001` and `[^`]* fix CCCC0002`/, what)
    assert.ok((await setTrddField(DD, C, 'parent-trdd', P, { iso: ISO })).ok, what)
    for (const id of [P, C]) fixCorpus(DD, { selector: (c) => c.id === id, neighbourhoodOf: id })
    const again = await finish()
    assert.ok(again.ok, `${what}, after the commands of the refusal: ${again.error}`)
    // A child in npt and in eht has a fault of its own, which this gate does not judge.
    assert.deepEqual([...findings()], has(place, 'npt') && has(place, 'eht') ? ['GRAPH-TWO-PARENTS'] : [], what)
  })
})

test('a TRDD that nobody keeps a record of can be completed: cancelled, named by a finished parent, or created for another one', async () => {
  const opts = { approver: 'user', iso: ISO, reason: 'x' }
  await sideBySide(['cancelled', 'finished parent', 'other parent'], async ({ DD, card, parent }, what) => {
    parent(['eht', 'derived-trdds'])
    if (what === 'finished parent') card(P, 'tasks', 'complete', ['release-via: publish', `eht: [TRDD-${C}]`, `derived-trdds: [TRDD-${C}]`])
    card(C, 'tasks', 'human_review', what === 'other parent' ? ['parent-trdd: QQQQ0003'] : [])
    const done = await archiveTrdd(DD, C, { ...opts, state: what === 'cancelled' ? 'cancelled' : 'complete' })
    assert.ok(done.ok, `${what}: ${done.error}`)
  })
})

test('two TRDDs that list the same one without a parent are both named, and no command names one of them', async () => {
  const { DD, card, parent } = corpus()
  parent(['derived-trdds'])
  card('QQQQ0003', 'tasks', 'todo', [`derived-trdds: [TRDD-${C}]`])
  card(C, 'tasks', 'human_review', [])
  const done = await archiveTrdd(DD, C, { approver: 'user', iso: ISO, reason: 'x', state: 'complete' })
  assert.ok(!done.ok)
  assert.match(done.error, /TRDD-PPPP0001 and TRDD-QQQQ0003 list it .* parent-trdd <one of them>`/)
})
