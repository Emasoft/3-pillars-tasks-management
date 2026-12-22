// Unit tests of the kanban-live rules (hooks/kanban-live/logic.ts, TRDD-RT5X9GDC), no kit stubs: every input is a real
// value of the kind the wiring passes. Expected texts, paths and keys are written out, never built from a constant of
// the module, so a changed rule or limit turns these red. The wire shapes follow the card's "Wire contract" section.
import { describe, expect, test } from 'claude-code/testing'

import {
  ancestorsOf,
  byeBody,
  capText,
  cardOf,
  commandsOf,
  createdOf,
  deltaOf,
  designFolders,
  headerOf,
  idOfName,
  listingDelta,
  needsMore,
  parseJson,
  parseRunFile,
  projectKey,
  projectName,
  reportParts,
  runFilePath,
  slugOf,
  snapshotOf,
  type Card,
} from '../kanban-live/logic'

const NAME = 'TRDD-20261220_195627+0100-RT5X9GDC-html-realtime-kanban.md'
const card = (id: string, column: string, more: Partial<Card> = {}): Card => ({ id, scope: 'project', column, title: `Title ${id}`, taskType: 'feature', created: '20261220_195627', ...more })
const keyed = (...cards: Card[]): Map<string, Card> => new Map(cards.map((c) => [`${c.scope}:${c.id}`, c]))

describe('the run file', () => {
  test('lives in the configuration folder', () => {
    expect(runFilePath('/home/tester/.claude')).toBe('/home/tester/.claude/3-pillars/kanban-live/run.json')
    expect(runFilePath('/cfg/')).toBe('/cfg/3-pillars/kanban-live/run.json')
  })

  test('is read only as version 1 with an integer port and a printable token', () => {
    const run = (value: unknown) => parseRunFile(JSON.stringify(value))
    expect(run({ v: 1, port: 4100, token: 'abc123', pid: 7, started: 1 })).toEqual({ port: 4100, token: 'abc123' })
    expect(run({ v: 2, port: 4100, token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: 41.5, token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: '4100', token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: 0, token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: 65536, token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: 4100, token: '' })).toBe(undefined)
    expect(run({ v: 1, port: 4100, token: 'a\r\nx-other: 1' })).toBe(undefined)
    expect(run({ v: 1, port: 4100 })).toBe(undefined)
    expect(run([1, 4100, 'abc'])).toBe(undefined)
    expect(parseRunFile('{"v":1,"port":41')).toBe(undefined)
    expect(parseRunFile(undefined)).toBe(undefined)
  })
})

describe('the header of a card', () => {
  test('takes the four fields from the first fence', () => {
    const text = '---\ntrdd-id: RT5X9GDC\ntitle: HTML realtime kanban page\ncolumn: dev\nupdated: 2026-12-22\ntask-type: feature\n---\n\n# Body\ncolumn: archived\n'
    expect(headerOf(text)).toEqual({ id: 'RT5X9GDC', title: 'HTML realtime kanban page', column: 'dev', taskType: 'feature' })
  })

  test('reads a JSON-quoted title, a single-quoted one, and drops a comment after a plain one', () => {
    expect(headerOf('---\ntrdd-id: A1\ntitle: "Fix: the \\"page\\" \\u00e9"\ncolumn: todo\n---\n')?.title).toBe('Fix: the "page" é')
    expect(headerOf("---\ntrdd-id: A1\ntitle: 'it''s here'\ncolumn: todo\n---\n")?.title).toBe("it's here")
    expect(headerOf('---\ntrdd-id: A1\ntitle: issue #42 is open\ncolumn: todo # moved\n---\n')).toEqual({ id: 'A1', title: 'issue', column: 'todo', taskType: '' })
  })

  test('no fence, no closing fence or no trdd-id is no card; no column is the empty column', () => {
    expect(headerOf('trdd-id: A1\ncolumn: dev\n')).toBe(undefined)
    expect(headerOf('---\ntrdd-id: A1\ncolumn: dev\n')).toBe(undefined)
    expect(headerOf('---\ntitle: no id\ncolumn: dev\n---\n')).toBe(undefined)
    expect(headerOf('---\ntrdd-id: A1\ntitle: x\n---\n')).toEqual({ id: 'A1', title: 'x', column: '', taskType: '' })
  })

  test('the first value of a key wins, an indented line is not a field, CRLF and a BOM are read', () => {
    const text = '\ufeff---\r\ntrdd-id: B2\r\ncolumn: dev\r\ncolumn: todo\r\nnested:\r\n  title: inner\r\ntitle: outer\r\n---\r\n'
    expect(headerOf(text)).toEqual({ id: 'B2', title: 'outer', column: 'dev', taskType: '' })
  })

  test('a field is cut to 200 characters and kept on one line', () => {
    const header = headerOf(`---\ntrdd-id: C3\ntitle: ${'x'.repeat(250)}\ncolumn: "a\\tb"\n---\n`)
    expect(header?.title).toBe(`${'x'.repeat(199)}…`)
    expect(header?.column).toBe('a b')
  })

  test('a closing fence past the text read asks for more', () => {
    expect(needsMore('---\ntrdd-id: A1\ntitle: long')).toBe(true)
    expect(needsMore('---\ntrdd-id: A1\n---\n')).toBe(false)
    expect(needsMore('# no front matter')).toBe(false)
  })
})

describe('names, keys and folders', () => {
  test('the created stamp and the id come from the file name', () => {
    expect(createdOf(NAME)).toBe('20261220_195627')
    expect(idOfName(NAME)).toBe('RT5X9GDC')
    expect(createdOf('README.md')).toBe('')
    expect(idOfName('README.md')).toBe(undefined)
  })

  test('a card carries its file name stamp and its scope', () => {
    expect(cardOf({ id: 'RT5X9GDC', title: 't', column: 'dev', taskType: 'feature' }, 'local', NAME)).toEqual({ id: 'RT5X9GDC', scope: 'local', column: 'dev', title: 't', taskType: 'feature', created: '20261220_195627' })
  })

  test('the project key is the SHA-256 of the real path, the name its last folder', async () => {
    expect(await projectKey('/work')).toBe('0c9a453fad615c83c57d57c2b2be05fa938f0791d7624db43827a033227bf78b')
    expect(projectName('/Volumes/Disk/Code/3-pillars-tasks-management')).toBe('3-pillars-tasks-management')
    expect(projectName('/')).toBe('/')
  })

  test('the slug is the path with every other character than a letter or a digit made a dash', () => {
    expect(slugOf('/Users/a b/Code.x/p_1')).toBe('-Users-a-b-Code-x-p-1')
  })

  test('the design folders: the project ones, then the two LOCAL roots', () => {
    expect(designFolders('/work', '/home/tester/.claude', '-work')).toEqual([
      { scope: 'project', path: '/work/design/tasks' },
      { scope: 'project', path: '/work/design/proposals' },
      { scope: 'project', path: '/work/design/archived' },
      { scope: 'local', path: '/work/.claude/local/design/tasks' },
      { scope: 'local', path: '/work/.claude/local/design/proposals' },
      { scope: 'local', path: '/work/.claude/local/design/archived' },
      { scope: 'local', path: '/home/tester/.claude/projects/-work/design/tasks' },
      { scope: 'local', path: '/home/tester/.claude/projects/-work/design/proposals' },
      { scope: 'local', path: '/home/tester/.claude/projects/-work/design/archived' },
    ])
  })

  test('the ancestors are searched nearest first, stopping at the home folder and never at the root', () => {
    expect(ancestorsOf('/home/tester/a/b/c', '/home/tester')).toEqual(['/home/tester/a/b', '/home/tester/a'])
    expect(ancestorsOf('/Volumes/Disk/Code/p', '/home/tester')).toEqual(['/Volumes/Disk/Code', '/Volumes/Disk', '/Volumes'])
    expect(ancestorsOf('/work', '/home/tester')).toEqual([])
  })
})

describe('the listing delta', () => {
  test('reads a new or changed card file, keeps an unchanged one, and names what left', () => {
    const prev = new Map([
      ['same.md', { mtimeMs: 10, size: 5, retry: false }],
      ['newer.md', { mtimeMs: 10, size: 5, retry: false }],
      ['longer.md', { mtimeMs: 10, size: 5, retry: false }],
      ['again.md', { mtimeMs: 10, size: 5, retry: true }],
      ['left.md', { mtimeMs: 10, size: 5, retry: false }],
    ])
    const entries = [
      { name: 'same.md', kind: 'file', size: 5, mtimeMs: 10 },
      { name: 'newer.md', kind: 'file', size: 5, mtimeMs: 11 },
      { name: 'longer.md', kind: 'file', size: 6, mtimeMs: 10 },
      { name: 'again.md', kind: 'file', size: 5, mtimeMs: 10 },
      { name: 'fresh.md', kind: 'file', size: 1, mtimeMs: 1 },
      { name: 'notes.txt', kind: 'file', size: 1, mtimeMs: 1 },
      { name: 'sub.md', kind: 'dir', size: 0, mtimeMs: 0 },
    ]
    const delta = listingDelta(prev, entries)
    expect(delta.keep.map(([name]) => name)).toEqual(['same.md'])
    expect(delta.read.map((entry) => entry.name)).toEqual(['newer.md', 'longer.md', 'again.md', 'fresh.md'])
    expect(delta.removed).toEqual(['left.md'])
  })
})

describe('the cards of a tick and what to report', () => {
  test('two files with one id: the newer one wins, on a tie the first path', () => {
    const old = card('A1', 'dev')
    const moved = card('A1', 'complete')
    expect([...snapshotOf([{ card: old, mtimeMs: 1, path: '/w/tasks/a.md' }, { card: moved, mtimeMs: 2, path: '/w/archived/a.md' }]).values()]).toEqual([moved])
    expect([...snapshotOf([{ card: moved, mtimeMs: 2, path: '/w/b.md' }, { card: old, mtimeMs: 2, path: '/w/a.md' }]).values()]).toEqual([old])
    expect(snapshotOf([{ card: old, mtimeMs: 1, path: '/a' }, { card: { ...old, scope: 'local' }, mtimeMs: 1, path: '/b' }]).size).toBe(2)
  })

  test('the delta holds the changed cards, and gone only ids no file has any more', () => {
    const reported = keyed(card('A1', 'dev'), card('B2', 'todo'), card('C3', 'plan'))
    const current = keyed(card('A1', 'dev'), card('B2', 'complete'), card('D4', 'todo'))
    expect(deltaOf(reported, current)).toEqual({ cards: [card('B2', 'complete'), card('D4', 'todo')], gone: [{ id: 'C3', scope: 'project' }] })
    expect(deltaOf(current, current)).toEqual({ cards: [], gone: [] })
  })

  test('a report is cut in parts of at most 300 cards, numbered from 1, all of one seq', () => {
    const cards = Array.from({ length: 700 }, (_, at) => card(`ID${at}`, 'dev'))
    const parts = reportParts({ instance: 's1', project: { key: 'k', name: 'p' }, seq: 7, full: true, cards, gone: [], bye: false })
    expect(parts.map((part) => [part.part, part.parts, part.seq, part.cards.length, part.full])).toEqual([[1, 3, 7, 300, true], [2, 3, 7, 300, true], [3, 3, 7, 100, true]])
    expect(parts.flatMap((part) => part.cards)).toEqual(cards)
  })

  test('an empty delta is one part, the heartbeat', () => {
    expect(reportParts({ instance: 's1', project: { key: 'k', name: 'p' }, seq: 2, full: false, cards: [], gone: [], bye: false })).toEqual([
      { v: 1, instance: 's1', project: { key: 'k', name: 'p' }, seq: 2, full: false, part: 1, parts: 1, cards: [], gone: [], bye: false },
    ])
  })

  test('no part body passes 1 MiB', () => {
    const wide = Array.from({ length: 900 }, (_, at) => card(`ID${at}`, 'dev', { title: '😀'.repeat(1000) }))
    const parts = reportParts({ instance: 's1', project: { key: 'k', name: 'p' }, seq: 1, full: true, cards: wide, gone: [], bye: false })
    for (const part of parts) expect(new TextEncoder().encode(JSON.stringify(part)).length <= 1_048_576).toBe(true)
    expect(parts.length > 3).toBe(true)
    expect(parts.flatMap((part) => part.cards)).toEqual(wide)
  })

  test('a bye is one empty part that says the session ends', () => {
    expect(byeBody('s1', { key: 'k', name: 'p' }, 9)).toEqual({ v: 1, instance: 's1', project: { key: 'k', name: 'p' }, seq: 9, full: false, part: 1, parts: 1, cards: [], gone: [], bye: true })
  })
})

describe('the helper reply', () => {
  test('only the snapshot command is taken', () => {
    expect(commandsOf(parseJson('{"v":1,"commands":[{"cmd":"snapshot"}]}'))).toEqual([{ cmd: 'snapshot' }])
    expect(commandsOf(parseJson('{"v":1,"commands":[]}'))).toEqual([])
    expect(commandsOf(parseJson('{"v":1,"commands":[{"cmd":"delete"},"snapshot",{"cmd":"SNAPSHOT"}]}'))).toEqual([])
    expect(commandsOf(parseJson('{"v":1,"commands":{"cmd":"snapshot"}}'))).toEqual([])
    expect(commandsOf(parseJson('not json'))).toEqual([])
  })
})

describe('text fields', () => {
  test('are cut by code points, with controls a space and a lone surrogate replaced', () => {
    expect(capText('😀'.repeat(201))).toBe(`${'😀'.repeat(199)}…`)
    expect(capText('a\nb\u0085c')).toBe('a b c')
    expect(capText('x\ud800y')).toBe('x\ufffdy')
    expect(capText('short')).toBe('short')
  })
})
