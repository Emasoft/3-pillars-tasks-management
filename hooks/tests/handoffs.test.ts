// Wiring tests of the handoffs mod through the kit (hooks/handoffs/register.ts, TRDD-0AL0B4Z0 increment 2): each test
// fires session.compact as Claude Code would and reads what the hook answered, wrote, read and asked of git.
//
// The files are a Map in this file, not files on disk: the kit refuses a test file that imports node:fs ("a hooks
// module imports its own files by relative path and "claude-code", nothing else", claude plugin test 2.1.327,
// 2026-11-18), and every $.fs call of a mod under test must be answered by a stub. So what $.fs.write does with a
// missing folder here is this file's own answer and no evidence about Claude Code (that was seen in a live run,
// TRDD-XHHL29MP run 1). No git runs either: the answers of $.process.run are written out below.
//
// Every expected text is written out, never built from a constant of the mod, so a changed default turns these red.
// The secrets are fake but have the real shapes; each is joined at run time so no scanner reads a whole one here.
import { describe, expect, mock, test, type MockClock } from 'claude-code/testing'

import { engineAnswers } from './engine-answers'
import { seedMasters } from './masters'
import { SLOW } from './slow'
import { HOME, PLUGIN, keyFor, signed, start } from './switch-world'

const ROOT = '/work/proj'
const DIR = `${ROOT}/design/handoffs`
const TASKS = `${ROOT}/design/tasks`
const SAVE = 'handoffs.save'
const DEBUG = 'handoffs.debug-log'
// The kit runs the plugin from a folder of its own, so its data folder is <name>@inline with the @ replaced.
const LOG = `${HOME}/.claude/plugins/data/${PLUGIN}-inline/debug/handoffs.log`
const END = '<!-- handoff:end -->'
// 2026-11-18T10:40:38Z. The file name and `created` hold this moment in the machine's own zone, so both are matched
// by their shape and never by a literal local time.
const AT = Date.UTC(2026, 10, 18, 10, 40, 38)

const GITHUB = ['ghp', '_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('')

const CARD_DEV = 'TRDD-20261118_104038+0100-0AL0B4Z0-a-mod.md'
const CARD_TODO = 'TRDD-20261117_090000+0100-AAAA1111-a-todo-card.md'
const CARD_REVIEW = 'TRDD-20261116_090000+0100-bbbb2222-a-review.md'
const CARD_LINK = 'TRDD-20261101_000000+0100-LINK0001-a-link.md'

/** A TRDD file as the board holds it: frontmatter, then a body the hook has no reason to read. */
function card(id: string, column: string, bodyBytes = 6000): string {
  return ['---', `trdd-id: ${id}`, 'title: A card of the test board', `column: ${column}`, 'task-type: feature', '---', '', '# A card', '', 'x'.repeat(bodyBytes), ''].join('\n')
}

type Run = { exitCode: number; stdout: string; stderr: string; isStdoutTruncated: boolean; isStderrTruncated: boolean }
const ran = (exitCode: number, stdout: string, stderr = ''): { value: Run } => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } })
const TWO_COMMITS = ran(0, 'a1b2c3d\tfeat: the first\n9f8e7d6\tfix: the second\n')
// What `git rev-parse --verify -q HEAD` answers in a repository that has a commit: exit 0 and the hash.
const HEAD_NAMES_A_COMMIT = ran(0, 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678\n')
// What `git symbolic-ref -q HEAD` answers when HEAD names a branch: exit 0 and the ref (TRDD-RQBX73CD).
const HEAD_NAMES_A_BRANCH = ran(0, 'refs/heads/master\n')

type World = {
  clock: MockClock
  store: Map<string, unknown>
  /** Every file, by its absolute path. A folder exists when a file lies under it. */
  files: Map<string, string>
  /** Paths a listing shows as a link (`other`), which the hook must never read. */
  links: Set<string>
  writes: Array<{ path: string; text: string }>
  reads: Array<{ path: string; offset: unknown; length: unknown }>
  listed: string[]
  logs: string[]
  logSinks: string[]
  toasts: string[]
  processCalls: Array<{ argv: string[]; cwd: unknown; timeoutMs: unknown }>
  /** What the git call that reads the last commits answers: a result, or a rejection (git missing, or still running at the timeout). */
  git: { value: Run } | { deny: string }
  /** What the second git call answers, the one that asks whether HEAD names a commit; it is made only after a log that failed. */
  gitHead: { value: Run } | { deny: string }
  /** What the third git call answers, the one that asks whether HEAD names a branch; it is made only after the second said HEAD names no commit. */
  gitBranch: { value: Run } | { deny: string }
  /** What the git grep filter of the tasks folder answers (TRDD-E5UTGA3X): a result, a rejection, or 'board' for an answer computed from the files. */
  grep: { value: Run } | { deny: string } | 'board'
  /** Every call of that filter, apart from the calls about the commits. */
  grepCalls: Array<{ argv: string[]; cwd: unknown; timeoutMs: unknown }>
  /** design/ is a link (TRDD-F3A04NRW point 10): git does not follow it in a pathspec. */
  designLinked: boolean
  /** For $.fs.stat with resolve: a path spelling and the real path it lands on. Any other path lands on itself. */
  realPaths: Map<string, string>
  /** When set, every $.fs.stat is refused with this reason, as when a hook refuses the call. */
  statDeny: string | undefined
  /** Paths $.fs.stat answers without a realPath. */
  unresolved: Set<string>
  /** When set, $.session.id is refused with this reason. */
  sessionDeny: string | undefined
  /** How many times $.session.id was asked, refused or not. */
  sessionReads: number
  refuseWrite: (path: string) => string | undefined
  refuseStoreGet: (key: string) => string | undefined
  /** How long, on the engine's clock, one read of a file of the tasks folder takes. */
  readCostMs: number
  session: string
  root: string
  repoRoot: string | null
  env: Record<string, string | undefined>
  /** Each time the event reached Claude Code's own compaction: the event, and the complete handoffs on disk then. */
  compactions: Array<{ e: any; complete: string[] }>
  /** What Claude Code's own compaction answers. */
  engineAnswer: unknown
}

const ENGINE_ANSWER = { messages: [{ role: 'user', text: 'the summary', toolUses: [] }], tokensBefore: 100, tokensAfter: 10 }
const bytesOf = (text: string): Uint8Array => new TextEncoder().encode(text)

// Each world is a session of its own. The mod keeps, by session id, what the session saved last, and nothing here
// says whether the kit loads the plugin anew for each test: with one id per world no test can meet another's.
let worlds = 0

// Register every stub the plugin's calls need; the kit wants them before the first call on $.
// `engine: false` leaves Claude Code's own compaction out, so nothing beneath the hook implements the event.
function world(on: any, store: Record<string, unknown> = {}, engine = true): World {
  const w: World = {
    clock: mock.clock(on, { now: AT }),
    store: new Map(Object.entries(store)),
    files: new Map(),
    links: new Set(),
    writes: [],
    reads: [],
    listed: [],
    logs: [],
    logSinks: [],
    toasts: [],
    processCalls: [],
    git: TWO_COMMITS,
    gitHead: HEAD_NAMES_A_COMMIT,
    gitBranch: HEAD_NAMES_A_BRANCH,
    // By default the filter cannot run, as with no git: the tests of the bounded reading hold the reading of every head.
    grep: { deny: 'git cannot start: spawn git ENOENT' },
    grepCalls: [],
    designLinked: false,
    realPaths: new Map(),
    statDeny: undefined,
    unresolved: new Set(),
    sessionDeny: undefined,
    sessionReads: 0,
    refuseWrite: () => undefined,
    refuseStoreGet: () => undefined,
    readCostMs: 0,
    session: `sess-${(worlds += 1)}`,
    root: ROOT,
    repoRoot: ROOT,
    env: { HOME },
    compactions: [],
    engineAnswer: ENGINE_ANSWER,
  }
  seedMasters(on, { read: (key) => (w.store.has(key) ? { value: w.store.get(key) } : undefined) })
  on('store.get', ($: any, e: any) => {
    const refused = w.refuseStoreGet(e.key)
    return refused === undefined ? { value: w.store.get(e.key) } : { deny: refused }
  })
  on('store.set', ($: any, e: any) => {
    w.store.set(e.key, e.value)
    return { value: undefined }
  })
  on('store.delete', ($: any, e: any) => {
    w.store.delete(e.key)
    return { value: undefined }
  })
  on('tool.register', ($: any, e: any) => ({ value: { tool: `mcp__${PLUGIN}__${e.name}` } }))
  on('command.register', ($: any, e: any) => ({ value: { command: e.name } }))
  on('env.get', ($: any, e: any) => ({ value: w.env[e.name] }))
  on('session.id', () => {
    w.sessionReads += 1
    return w.sessionDeny === undefined ? { value: w.session } : { deny: w.sessionDeny }
  })
  on('session.root', () => ({ value: w.root }))
  on('session.repo', () => ({ value: w.repoRoot === null ? null : { root: w.repoRoot, remote: null, internal: false, name: null } }))
  const under = (folder: string): string[] => [...w.files.keys(), ...w.links].filter((file) => file.startsWith(`${folder}/`))
  on('fs.exists', ($: any, e: any) => ({ value: w.files.has(e.path) || under(e.path).length > 0 }))
  // A path lands on what `realPaths` names for it, any other on itself (TRDD-WU4BZ4F6, as the drafts tests have it).
  // With `statDeny` set every stat is refused; a path in `unresolved` stats but has no real path.
  on('fs.stat', ($: any, e: any) => {
    if (w.statDeny !== undefined) return { deny: w.statDeny }
    const stat = { kind: 'dir', size: 0, mtimeMs: 0, isLink: w.realPaths.has(e.path) }
    if (!e.resolve || w.unresolved.has(e.path)) return { value: stat }
    return { value: { ...stat, realPath: w.realPaths.get(e.path) ?? e.path } }
  })
  on('fs.list', ($: any, e: any) => {
    w.listed.push(e.path)
    const names = new Set(under(e.path).map((file) => file.slice(e.path.length + 1).split('/')[0]!))
    return {
      value: [...names].map((name) => {
        const full = `${e.path}/${name}`
        if (w.links.has(full)) return { name, kind: 'other', size: 0, mtimeMs: 0, isLink: true }
        const text = w.files.get(full)
        return text === undefined ? { name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false } : { name, kind: 'file', size: bytesOf(text).length, mtimeMs: 1, isLink: false }
      }),
    }
  })
  // A read with a range answers that range of the file's bytes, as Claude Code's own read does (types, fs.read).
  on('fs.read', async ($: any, e: any) => {
    w.reads.push({ path: e.path, offset: e.offset, length: e.length })
    const text = w.files.get(e.path)
    if (text === undefined) return { deny: `ENOENT: no such file or directory, open '${e.path}'` }
    if (String(e.path).startsWith(`${TASKS}/`) && w.readCostMs > 0) await w.clock.advance(w.readCostMs)
    if (e.offset === undefined && e.length === undefined) return { value: text }
    const from = e.offset ?? 0
    return { value: new TextDecoder().decode(bytesOf(text).slice(from, e.length === undefined ? undefined : from + e.length)) }
  })
  on('fs.write', ($: any, e: any) => {
    // A throwing test hook is skipped by the kit; { deny } is how a call on $ is made to reject.
    const refused = w.refuseWrite(e.path)
    if (refused !== undefined) return { deny: refused }
    w.writes.push({ path: e.path, text: e.text })
    w.files.set(e.path, e.text)
    return { value: undefined }
  })
  // TRDD-E5UTGA3X: what `git grep --no-index -l` answers from the board, by the same column line as gitGrepArgs: the files
  // of the folder its pathspec names under its cwd, one level deep, each by its path from the cwd. TRDD-F3A04NRW point 10:
  // with `designLinked`, a pathspec through the link at design/ finds nothing and exits 1, as real git does
  // (tests/handoffs-git-grep.test.mjs); a cwd reached through the link is the folder the link leads to.
  const boardGrep = (argv: readonly string[], cwd: unknown): { value: Run } => {
    const spec = argv[argv.length - 1]!
    if (w.designLinked && /^design(?:\/|$)/.test(spec)) return ran(1, '')
    const base = String(cwd).replace(/\/+$/, '')
    const folder = spec === '.' ? base : `${base}/${spec}`
    const line = /^column:[ \t]*(verify_assumptions|plan|dispatch|dev|testing|ai_review|human_review)[ \t\r]*$/m
    const hits = [...w.files.entries()].filter(([path, text]) => path.startsWith(`${folder}/`) && !path.slice(folder.length + 1).includes('/') && line.test(text))
    return ran(hits.length > 0 ? 0 : 1, hits.map(([path]) => `${spec === '.' ? '' : `${spec}/`}${path.slice(folder.length + 1)}\n`).join(''))
  }
  on('process.run', ($: any, e: any) => {
    if (e.argv[1] === 'grep') {
      w.grepCalls.push({ argv: [...e.argv], cwd: e.init?.cwd, timeoutMs: e.init?.timeoutMs })
      return w.grep === 'board' ? boardGrep(e.argv, e.init?.cwd) : w.grep
    }
    w.processCalls.push({ argv: [...e.argv], cwd: e.init?.cwd, timeoutMs: e.init?.timeoutMs })
    // Answered by its arguments: the call that asks whether HEAD names a commit gets `gitHead`, the one that asks
    // whether HEAD names a branch gets `gitBranch`, the log gets `git`.
    return e.argv[1] === 'rev-parse' ? w.gitHead : e.argv[1] === 'symbolic-ref' ? w.gitBranch : w.git
  })
  on('ui.toast', ($: any, e: any) => {
    w.toasts.push(e.text)
    return { value: undefined }
  })
  on('ui.log', ($: any, e: any) => {
    w.logs.push(e.text)
    w.logSinks.push(String(e.to))
    return { value: undefined }
  })
  on('ui.panes', () => ({ value: [] }))
  // Claude Code's own compaction, beneath the hook: it records what was on disk at the moment it was reached, which
  // is how a test shows that the handoff was written BEFORE the compaction and not after it.
  if (engine) {
    on('session.compact', ($: any, e: any) => {
      w.compactions.push({ e, complete: handoffs(w).filter((file) => w.files.get(file)!.trimEnd().endsWith(END)) })
      return w.engineAnswer
    })
  }
  engineAnswers(on)
  return w
}

/** The files in the handoffs folder, in the order they were written. */
const handoffs = (w: World): string[] => [...w.files.keys()].filter((file) => file.startsWith(`${DIR}/`))
const handoffLines = (w: World): string[] => w.logs.filter((line) => line.startsWith('handoffs:'))
const dataWrites = (w: World): string[] => w.writes.map((write) => write.path).filter((file) => file.includes('/plugins/data/'))
/** The path of every write into the handoffs folder, in order: one entry per time a handoff was written. */
const saves = (w: World): string[] => w.writes.map((write) => write.path).filter((file) => file.startsWith(`${DIR}/`))

/** A transcript of `n` messages, each with the handle Claude Code stamps on it; the last one's is `h-<n>`. */
const transcript = (n: number): any[] => Array.from({ length: n }, (_, i) => ({ role: i % 2 === 0 ? 'user' : 'assistant', text: `message ${i + 1}`, toolUses: [], handle: `h-${i + 1}` }))
const compact = ($: any, trigger = 'manual', messages = 4, more: Record<string, unknown> = {}): Promise<any> => $.session.compact({ trigger, messages: transcript(messages), ...more })

/**
 * The 12 characters a handoff's name holds of its compaction: the start of the SHA-256 of the JSON list of the
 * session id, the message count and the last handle. Built here, not with compactionIdentity: a change of the key's
 * shape must turn these tests red.
 */
async function key12(session: string, count: number, lastHandle: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytesOf(JSON.stringify([session, count, lastHandle]))))
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12)
}

/** The name of a handoff file: local time, offset, the key. */
const nameOf = (key: string): RegExp => new RegExp(`^${DIR}/\\d{8}_\\d{6}[+-]\\d{4}-${key}\\.md$`)

/**
 * The whole text of a handoff with these two sections, for the file at `file`; `created` is matched by its shape.
 * `updated` says whether the file must hold the line of a handoff written again, also matched by its shape.
 */
function expectHandoff(w: World, file: string, trigger: string, work: string[], commits: string[], updated = false): void {
  const text = w.files.get(file)!
  expect(text).toMatch(/^created: "\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}"$/m)
  if (updated) expect(text).toMatch(/^updated: "\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}"$/m)
  expect(text.replace(/^created: ".*"$/m, 'created: "<when>"').replace(/^updated: ".*"$/m, 'updated: "<then>"')).toBe(
    [
      '---',
      `id: "${file.slice(DIR.length + 1, -'.md'.length)}"`,
      'created: "<when>"',
      ...(updated ? ['updated: "<then>"'] : []),
      `session: "${w.session}"`,
      `trigger: "${trigger}"`,
      '---',
      '',
      '# Handoff before a compaction',
      '',
      'Written by the handoffs mod before the conversation of this session was compacted. It points to the records and',
      'copies no state out of them: the STATE block of each TRDD below is the record, so read that first.',
      '',
      ...work,
      '',
      ...commits,
      '',
      END,
      '',
    ].join('\n'),
  )
}

const NO_WORK = ['## TRDDs in work (0)', '', 'No TRDD in design/tasks is in a work column (verify_assumptions, plan, dispatch, dev, testing, ai_review, human_review).']
const TWO_LISTED = ['## Last commits (2)', '', '- a1b2c3d feat: the first', '- 9f8e7d6 fix: the second']
const COMMITS_UNREAD = ['## Last commits (0)', '', 'Not read: the git call failed or ran out of time, so the last commits are not listed here.']

/** The board of most tests: one TRDD in dev, one in human_review, one in todo, a file that is no TRDD, and a link. */
function board(w: World): void {
  w.files.set(`${TASKS}/${CARD_DEV}`, card('0AL0B4Z0', 'dev'))
  w.files.set(`${TASKS}/${CARD_TODO}`, card('AAAA1111', 'todo'))
  w.files.set(`${TASKS}/${CARD_REVIEW}`, card('bbbb2222', 'human_review'))
  w.files.set(`${TASKS}/README.md`, card('ZZZZ9999', 'dev'))
  w.links.add(`${TASKS}/${CARD_LINK}`)
}
const BOARD_WORK = ['## TRDDs in work (2)', '', `- TRDD-BBBB2222: design/tasks/${CARD_REVIEW}`, `- TRDD-0AL0B4Z0: design/tasks/${CARD_DEV}`]

/**
 * The debug file is written after the event returns, through calls a test cannot await: settle the clock, each move
 * letting the event loop run, until the condition holds (as debug-log.test.ts does).
 */
async function until(w: World, what: string, holds: () => boolean): Promise<void> {
  for (let look = 0; look < 2000; look++) {
    await w.clock.advance(0)
    if (holds()) return
  }
  throw new Error(`timed out waiting until ${what}`)
}

describe('handoffs: the save before a compaction', () => {
  test('a compaction saves one handoff before it is passed on: the TRDDs in work by id and file, the last commits', SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    await start($)
    const out = await compact($, 'manual')
    expect(out).toEqual(ENGINE_ANSWER)
    const key = await key12(w.session, 4, 'h-4')
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expect(files[0]).toMatch(nameOf(key))
    expectHandoff(w, files[0]!, 'manual', BOARD_WORK, TWO_LISTED)
    // Claude Code's own compaction was reached once, and the handoff was complete on disk at that moment.
    expect(w.compactions.length).toBe(1)
    expect(w.compactions[0]!.complete).toEqual(files)
    expect(w.compactions[0]!.e.trigger).toBe('manual')
    // Git was asked once, with no shell, in the project folder, with the timeout of the mod.
    expect(w.processCalls).toEqual([{ argv: ['git', 'log', '-n', '10', '--format=%h%x09%s'], cwd: ROOT, timeoutMs: 5000 }])
    // Only the head of each TRDD file was read, newest first; the file that is no TRDD and the link were not read.
    expect(w.reads).toEqual([CARD_DEV, CARD_TODO, CARD_REVIEW].map((name) => ({ path: `${TASKS}/${name}`, offset: 0, length: 4096 })))
    // The debug log is off by default: no line anywhere, no file in the plugin's data folder, no toast.
    await until(w, 'the clock settled', () => true)
    expect(handoffLines(w)).toEqual([])
    expect(dataWrites(w)).toEqual([])
    expect(w.toasts).toEqual([])
  })

  test('with the switch handoffs.save off the compaction is passed on, and nothing is listed, read, asked of git or written, nor the session id read', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(SAVE)]: await signed(SAVE, false, 5_000) })
    board(w)
    await start($)
    const reads = w.sessionReads
    const out = await compact($, 'manual')
    expect(out).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    expect(w.listed).toEqual([])
    expect(w.reads).toEqual([])
    expect(w.processCalls).toEqual([])
    expect(handoffs(w)).toEqual([])
    // TRDD-J29UO1OT: off, the mod reads no session id either.
    expect(w.sessionReads - reads).toBe(0)
    expect(w.grepCalls).toEqual([])
  })

  test("a subagent's own compaction gets no handoff and is passed on", SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    await start($)
    const out = await compact($, 'auto', 4, { agentId: 'agent-7' })
    expect(out).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    expect(w.compactions[0]!.e.agentId).toBe('agent-7')
    expect(w.listed).toEqual([])
    expect(w.processCalls).toEqual([])
    expect(handoffs(w)).toEqual([])
  })

  test('a compaction already saved is not saved again; a file not written to its end does not count; another compaction gets its own file', SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    await start($)
    await compact($, 'precompute')
    const first = handoffs(w)
    expect(first.length).toBe(1)
    // The same session, message count and last handle: the same compaction. It is passed on, and nothing is written.
    expect(await compact($, 'auto')).toEqual(ENGINE_ANSWER)
    expect(w.writes.length).toBe(1)
    expect(w.compactions.length).toBe(2)
    expect(w.processCalls.length).toBe(1)
    // The file cut short (no end line) is no handoff: the same compaction, a second later, is saved again.
    w.files.set(first[0]!, w.files.get(first[0]!)!.replace(`${END}\n`, ''))
    await w.clock.advance(1000)
    await compact($, 'auto')
    const second = handoffs(w)
    expect(second.length).toBe(2)
    expect(second[1]).toMatch(nameOf(await key12(w.session, 4, 'h-4')))
    expectHandoff(w, second[1]!, 'auto', BOARD_WORK, TWO_LISTED)
    expect(w.compactions[2]!.complete).toEqual([second[1]])
    // One more message: another compaction, another key, another file.
    await compact($, 'manual', 5)
    const third = handoffs(w)
    expect(third.length).toBe(3)
    expect(third[2]).toMatch(nameOf(await key12(w.session, 5, 'h-5')))
  })

  // A transcript with no message is no case: next refuses it ("next() passed an argument with an empty messages (a
  // compaction leaves at least one)", claude plugin test 2.1.327). A message without a handle is one: by the types,
  // a message a mod above built carries none.
  test('a last message that carries no handle is saved under the key of an empty last handle', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    await start($)
    const messages = transcript(3)
    delete messages[2].handle
    expect(await $.session.compact({ trigger: 'manual', messages })).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expect(files[0]).toMatch(nameOf(await key12(w.session, 3, '')))
    // The one line is the save's: the hook did not fail on the way (its failure would be a line of its own).
    expect(handoffLines(w)).toEqual([`handoffs: saved design/handoffs/${files[0]!.slice(DIR.length + 1)} before the compaction (trigger manual; TRDDs in work: 0; commits listed: 2; secret values masked: 0)`])
  })

  test('a project with neither design/tasks nor design/handoffs is saved with an empty list, and no folder is asked for first', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expectHandoff(w, files[0]!, 'manual', NO_WORK, TWO_LISTED)
    // Neither folder exists, so neither was listed, and the one write is the handoff itself.
    expect(w.listed).toEqual([])
    expect(w.writes.map((write) => write.path)).toEqual(files)
  })
})

describe('handoffs: git', () => {
  test('a git that exits with a failure does not cost the handoff, and what it wrote is not in the file', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    w.git = ran(128, 'not-a-hash\tthis line must not be listed\n', `fatal: not a git repository: ${HOME}/proj/.git with ${GITHUB}`)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expectHandoff(w, files[0]!, 'manual', BOARD_WORK, COMMITS_UNREAD)
    expect(w.compactions[0]!.complete).toEqual(files)
    // The reason goes to the debug log only, masked: no secret and no home folder.
    const lines = handoffLines(w)
    expect(lines[0]).toBe('handoffs: the last commits could not be read, so the handoff is written without them: git exited with 128: fatal: not a git repository: ~/proj/.git with [REDACTED:github-token]')
    expect(lines[1]).toBe(`handoffs: saved design/handoffs/${files[0]!.slice(DIR.length + 1)} before the compaction (trigger manual; TRDDs in work: 2; commits not read; secret values masked: 0)`)
    expect(lines.length).toBe(2)
    // Git was asked twice, each time with no shell, in the project folder and with the timeout of the mod: the log,
    // and after its failure whether HEAD names a commit. It does (exit 0), so this is a git that failed and no
    // repository without a commit.
    expect(w.processCalls).toEqual([
      { argv: ['git', 'log', '-n', '10', '--format=%h%x09%s'], cwd: ROOT, timeoutMs: 5000 },
      { argv: ['git', 'rev-parse', '--verify', '-q', 'HEAD'], cwd: ROOT, timeoutMs: 5000 },
    ])
  })

  // TRDD-BBWS28YG and TRDD-RQBX73CD. The answers are the ones the main session measured with git 2.56.0 in a shell
  // (the matrix of TRDD-RQBX73CD), in a repository with no commit; they were not seen as $.process.run reports them
  // inside a hook.
  test('a branch with no commit yet is no git that failed: after the failed log one call asks whether HEAD names a commit, a third whether HEAD names a branch, and the handoff says the current branch has none', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    w.git = ran(128, '', "fatal: your current branch 'master' does not have any commits yet")
    w.gitHead = ran(1, '')
    w.gitBranch = ran(0, 'refs/heads/master\n')
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expectHandoff(w, files[0]!, 'manual', BOARD_WORK, ['## Last commits (0)', '', 'The current branch has no commit yet.'])
    expect(w.compactions[0]!.complete).toEqual(files)
    expect(w.processCalls).toEqual([
      { argv: ['git', 'log', '-n', '10', '--format=%h%x09%s'], cwd: ROOT, timeoutMs: 5000 },
      { argv: ['git', 'rev-parse', '--verify', '-q', 'HEAD'], cwd: ROOT, timeoutMs: 5000 },
      { argv: ['git', 'symbolic-ref', '-q', 'HEAD'], cwd: ROOT, timeoutMs: 5000 },
    ])
    // No line says the commits could not be read: the one line is the save's, with no commit listed.
    expect(handoffLines(w)).toEqual([`handoffs: saved design/handoffs/${files[0]!.slice(DIR.length + 1)} before the compaction (trigger manual; TRDDs in work: 2; commits listed: 0; secret values masked: 0)`])
  })

  // TRDD-RQBX73CD, cases (c) and (d) of its matrix: a branch ref file that holds text that is no hash, or is empty.
  // The log and the second call answer as for a branch with no commit; the third call exits 128.
  test('a branch ref that holds no hash is a git that failed: the third call exits 128, the commits are not read, and the reason of the log is on the debug line', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    w.git = ran(128, '', 'fatal: your current branch appears to be broken')
    w.gitHead = ran(1, '')
    w.gitBranch = ran(128, '', 'fatal: No such ref: HEAD')
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expectHandoff(w, files[0]!, 'manual', BOARD_WORK, COMMITS_UNREAD)
    expect(w.processCalls).toEqual([
      { argv: ['git', 'log', '-n', '10', '--format=%h%x09%s'], cwd: ROOT, timeoutMs: 5000 },
      { argv: ['git', 'rev-parse', '--verify', '-q', 'HEAD'], cwd: ROOT, timeoutMs: 5000 },
      { argv: ['git', 'symbolic-ref', '-q', 'HEAD'], cwd: ROOT, timeoutMs: 5000 },
    ])
    expect(handoffLines(w)).toEqual([
      'handoffs: the last commits could not be read, so the handoff is written without them: git exited with 128: fatal: your current branch appears to be broken',
      `handoffs: saved design/handoffs/${files[0]!.slice(DIR.length + 1)} before the compaction (trigger manual; TRDDs in work: 2; commits not read; secret values masked: 0)`,
    ])
  })

  test('the third call is not made when the second exits 0 (HEAD names a commit) or 128 (a git that failed)', SLOW, async ($, on) => {
    const w = world(on)
    w.git = ran(128, '', 'fatal: bad object HEAD')
    await start($)
    let count = 3
    for (const answer of [ran(0, '0123456789abcdef0123456789abcdef01234567\n'), ran(128, '', 'fatal: unexpected line in .git/packed-refs')]) {
      count += 1
      w.gitHead = answer
      expect(await compact($, 'auto', count)).toEqual(ENGINE_ANSWER)
    }
    const files = handoffs(w)
    expect(files.length).toBe(2)
    for (const file of files) expectHandoff(w, file, 'auto', NO_WORK, COMMITS_UNREAD)
    expect(w.processCalls.map((call) => call.argv[1])).toEqual(['log', 'rev-parse', 'log', 'rev-parse'])
  })

  test('a third call that is refused, runs out of time or exits with a code other than 0 keeps the case a git that failed', SLOW, async ($, on) => {
    const w = world(on)
    w.git = ran(128, '', 'fatal: your current branch appears to be broken')
    w.gitHead = ran(1, '')
    await start($)
    // A rejection is how the call reports a git that cannot start and one still running at its timeout (types).
    const answers: Array<{ value: Run } | { deny: string }> = [{ deny: 'git: command not found' }, { deny: 'the process ran out of time after 5000 ms' }, ran(1, ''), ran(2, '')]
    let count = 3
    for (const answer of answers) {
      count += 1
      w.gitBranch = answer
      expect(await compact($, 'auto', count)).toEqual(ENGINE_ANSWER)
    }
    const files = handoffs(w)
    expect(files.length).toBe(4)
    for (const file of files) expectHandoff(w, file, 'auto', NO_WORK, COMMITS_UNREAD)
    // Three calls for each of the four compactions, the third with the bound of the mod.
    const triple = ['log', 'rev-parse', 'symbolic-ref']
    expect(w.processCalls.map((call) => call.argv[1])).toEqual([...triple, ...triple, ...triple, ...triple])
    for (const call of w.processCalls) expect({ cwd: call.cwd, timeoutMs: call.timeoutMs }).toEqual({ cwd: ROOT, timeoutMs: 5000 })
  })

  test('a failed log stays a git that failed unless the second call exits 1 with no output: another exit code, an output with exit 1, or a call that rejects', SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    w.git = ran(128, '', 'fatal: not a git repository (or any of the parent directories): .git')
    await start($)
    const answers: Array<{ value: Run } | { deny: string }> = [ran(128, '', 'fatal: not a git repository'), ran(1, 'a1b2c3d\n'), ran(2, ''), { deny: 'git: command not found' }]
    let count = 3
    for (const answer of answers) {
      count += 1
      w.gitHead = answer
      expect(await compact($, 'auto', count)).toEqual(ENGINE_ANSWER)
    }
    const files = handoffs(w)
    expect(files.length).toBe(4)
    for (const file of files) expectHandoff(w, file, 'auto', BOARD_WORK, COMMITS_UNREAD)
    // Two calls for each of the four compactions: the second one was made, and its answer did not empty the list.
    expect(w.processCalls.map((call) => call.argv[1])).toEqual(['log', 'rev-parse', 'log', 'rev-parse', 'log', 'rev-parse', 'log', 'rev-parse'])
  })

  test('a git that is missing or still runs at the timeout (the call rejects) does not cost the handoff', SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    w.git = { deny: 'git: command not found' }
    await start($)
    expect(await compact($, 'auto')).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expectHandoff(w, files[0]!, 'auto', BOARD_WORK, COMMITS_UNREAD)
    expect(w.compactions[0]!.complete).toEqual(files)
    expect(w.processCalls.length).toBe(1)
  })

  test('outside a repository git is not asked, and the handoff says the project is none', SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    w.repoRoot = null
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expectHandoff(w, files[0]!, 'manual', BOARD_WORK, ['## Last commits (0)', '', 'Not read: this project is no git repository.'])
    expect(w.processCalls).toEqual([])
  })

  test('with a repository at the home folder the base is the session root, and git is not asked for the commits of the home folder', SLOW, async ($, on) => {
    const w = world(on)
    w.root = `${HOME}/proj`
    w.repoRoot = HOME
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.processCalls).toEqual([])
    const written = w.writes.map((write) => write.path)
    expect(written.length).toBe(1)
    expect(written[0]!.startsWith(`${HOME}/proj/design/handoffs/`)).toBe(true)
    expect(w.writes[0]!.text).toContain('\n## Last commits (0)\n\nNot read: this project is no git repository.\n')
  })

  test('a secret in a commit subject is not in the file: its label is', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    w.git = ran(0, `a1b2c3d\tfix: rotate the token ${GITHUB} of the bot\n9f8e7d6\tfix: the second\n`)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expectHandoff(w, files[0]!, 'manual', NO_WORK, ['## Last commits (2)', '', '- a1b2c3d fix: rotate the token [REDACTED:github-token] of the bot', '- 9f8e7d6 fix: the second'])
    for (const file of w.files.values()) expect(file).not.toContain(GITHUB)
    for (const line of w.logs) expect(line).not.toContain(GITHUB)
    expect(handoffLines(w)).toEqual([`handoffs: saved design/handoffs/${files[0]!.slice(DIR.length + 1)} before the compaction (trigger manual; TRDDs in work: 0; commits listed: 2; secret values masked: 1)`])
  })
})

describe('handoffs: a save that failed', () => {
  // What a refused write says: a path in the home folder, a secret, a second line, and more than the cap holds.
  const REFUSAL = `EACCES: permission denied, open '${HOME}/proj/x.md' while ${GITHUB} was set\nsecond line ${'y'.repeat(600)}`

  test("a person's own /compact whose handoff cannot be written is skipped, and the reason is masked, on one line and cut", SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    w.refuseWrite = (file) => (file.startsWith(`${DIR}/`) ? REFUSAL : undefined)
    await start($)
    const out = await compact($, 'manual')
    // Skipped: Claude Code's own compaction was never reached.
    expect(w.compactions).toEqual([])
    expect(Object.keys(out)).toEqual(['skip'])
    const head = 'Not compacted: the handoff of this compaction could not be saved ('
    expect(out.skip.startsWith(head)).toBe(true)
    expect(out.skip.endsWith(').')).toBe(true)
    const reason = out.skip.slice(head.length, -2)
    expect(reason).toContain("EACCES: permission denied, open '~/proj/x.md' while [REDACTED:github-token] was set second line yyyy")
    expect(reason).not.toContain(GITHUB)
    expect(reason).not.toContain(HOME)
    expect(reason).not.toContain('\n')
    expect(Array.from(reason).length <= 300).toBe(true)
    expect(Array.from(reason).length > 250).toBe(true)
    expect(handoffs(w)).toEqual([])
  })

  test('on every other trigger a handoff that cannot be written does not stop the compaction', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    w.refuseWrite = (file) => (file.startsWith(`${DIR}/`) ? REFUSAL : undefined)
    await start($)
    let count = 3
    for (const trigger of ['auto', 'plugin', 'precompute']) {
      count += 1
      expect(await compact($, trigger, count)).toEqual(ENGINE_ANSWER)
    }
    expect(w.compactions.map((seen) => seen.e.trigger)).toEqual(['auto', 'plugin', 'precompute'])
    expect(handoffs(w)).toEqual([])
    // With the debug log on, each failure is one masked line that says the compaction went on.
    const lines = handoffLines(w)
    expect(lines.length).toBe(3)
    expect(lines[0]!.startsWith('handoffs: the handoff could not be saved, the compaction goes on (trigger auto): ')).toBe(true)
    for (const line of lines) {
      expect(line).not.toContain(GITHUB)
      expect(line).not.toContain(HOME)
    }
  })

  test("without a home folder a person's /compact is skipped and says why; nothing is written", SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    await start($)
    w.env = {}
    const out = await compact($, 'manual')
    expect(out).toEqual({ skip: 'Not compacted: the handoff of this compaction could not be saved (neither HOME nor USERPROFILE is set, so the home folder cannot be told from a project folder).' })
    expect(w.compactions).toEqual([])
    expect(w.writes).toEqual([])
  })

  test('a session in the home folder has no project: no handoff, and the compaction is passed on, also a person\'s own', SLOW, async ($, on) => {
    const w = world(on)
    w.root = HOME
    w.repoRoot = null
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    expect(w.writes).toEqual([])
    expect(w.listed).toEqual([])
  })

  test('a throw inside the hook passes the compaction on: the save switch cannot be read', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    await start($)
    w.refuseStoreGet = (key) => (key === keyFor(SAVE) ? `the store is locked by ${GITHUB}` : undefined)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    expect(handoffs(w)).toEqual([])
    const lines = handoffLines(w)
    expect(lines.length).toBe(1)
    // No handoff of this compaction is in the memory of the mod, so the person gets the line (TRDD-EQ4X0XL3).
    expect(lines[0]!.startsWith('handoffs: the hook failed before it passed the compaction on, so the handoff of this compaction may be missing, and the compaction goes on: ')).toBe(true)
    expect(w.logSinks[w.logs.indexOf(lines[0]!)]).not.toBe('debug')
    expect(lines[0]).not.toContain(GITHUB)
  })

  // TRDD-M8KUORHJ. The double fault: a person's own /compact whose handoff cannot be written, the one case the hook skips,
  // and then the line of that failure throws (its switch cannot be read), so the hook fails before it answers. The
  // catch handler passes the compaction on: a mod that fails never holds a person's /compact back (the decision named in
  // the comment of the catch handler), and the compaction goes on without a handoff.
  test("a person's own /compact goes on without a handoff when the mod fails after its save failed", SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    await start($)
    w.refuseWrite = (file) => (file.startsWith(`${DIR}/`) ? 'the disk is full' : undefined)
    w.refuseStoreGet = (key) => (key === keyFor(DEBUG) ? 'the store is locked' : undefined)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    expect(handoffs(w)).toEqual([])
  })

  test('a throw inside the hook passes the compaction on also when its failure line cannot be raised: no switch can be read', SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    await start($)
    w.refuseStoreGet = () => 'the store cannot be read'
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    expect(handoffs(w)).toEqual([])
  })

  // TRDD-TH0E6PR9, TRDD-LJCSHLPO. The branch of a failed save passes the compaction on by the rule of a dispatch with no
  // save, which needs the session id. A session id that cannot be read fails the save, and that branch keeps the
  // failed read of the save: it asks no second time, the hook does not go through its catch handler, and the dispatch
  // raises one line.
  test('a session id that cannot be read does not stop a compaction that is not a person\'s own: no handoff, the compaction passed on once, one line, and the id asked once', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    await start($)
    w.sessionDeny = 'the session has no id'
    const reads = w.sessionReads
    expect(await compact($, 'auto')).toEqual(ENGINE_ANSWER)
    expect(w.sessionReads - reads).toBe(1)
    expect(w.compactions.length).toBe(1)
    expect(w.writes.filter((write) => write.path.startsWith(DIR))).toEqual([])
    const lines = handoffLines(w)
    expect(lines.length).toBe(1)
    expect(lines[0]!.startsWith('handoffs: the handoff could not be saved, the compaction goes on (trigger auto): ')).toBe(true)
  })

  test('a compaction that fails beneath the hook fails as it would without the mod: the handoff is saved, nothing is refused, and no failure of the hook is logged', SLOW, async ($, on) => {
    // No stub of Claude Code's own compaction: nothing beneath the hook implements the event, so next(e) rejects and
    // the hook failed after it had passed the compaction on.
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) }, false)
    await start($)
    let out: unknown
    let failure = ''
    try {
      out = await compact($, 'auto', 4)
    } catch (error) {
      failure = String(error)
    }
    expect(out).toBe(undefined)
    expect(failure).toContain('no implementation for session.compact')
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expect(handoffLines(w)).toEqual([`handoffs: saved design/handoffs/${files[0]!.slice(DIR.length + 1)} before the compaction (trigger auto; TRDDs in work: 0; commits listed: 2; secret values masked: 0)`])
  })
})

// What Claude Code does with a refused automatic compaction was seen in a run (TRDD-XHHL29MP): it comes back at later
// requests with more messages and another last handle. That next(e) resolves to an object whose only key is `skip`, a
// string, when something further down refused was seen in runs of the same TRDD for a manual /compact (a second mod
// further down, passed after the watching one; a classic PreCompact hook that exits 2), with throwaway plugins and not
// this mod. Not run: the reverse order of the two mods, an automatic trigger with a block, a block through a JSON
// decision. The engine stub below answers that shape.
describe('handoffs: a compaction that was refused further down and comes back', () => {
  const REFUSED = { skip: 'Refused by a mod further down the chain.' }
  const createdLine = (text: string): string => /^created: ".*"$/m.exec(text)![0]
  const updatedLine = (text: string): string => /^updated: ".*"$/m.exec(text)![0]

  test('it is written into the same file at each dispatch, not into a new one; once it went through, the next compaction gets its own', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    w.engineAnswer = REFUSED
    await start($)
    // Dispatch 1: saved, then refused further down. The refusal goes back to Claude Code as it came.
    expect(await compact($, 'auto', 11)).toEqual(REFUSED)
    expect(handoffs(w).length).toBe(1)
    const file = handoffs(w)[0]!
    expect(file).toMatch(nameOf(await key12(w.session, 11, 'h-11')))
    expectHandoff(w, file, 'auto', BOARD_WORK, TWO_LISTED)
    const first = w.files.get(file)!
    // Dispatch 2, as the run showed it: later, more messages, another last handle. The board and the commits moved.
    await w.clock.advance(2_000)
    w.files.set(`${TASKS}/${CARD_TODO}`, card('AAAA1111', 'testing'))
    w.git = ran(0, 'c0ffee1\tfeat: the third\n')
    expect(await compact($, 'auto', 13)).toEqual(REFUSED)
    expect(handoffs(w)).toEqual([file])
    expect(saves(w)).toEqual([file, file])
    const WORK_3 = ['## TRDDs in work (3)', '', `- TRDD-BBBB2222: design/tasks/${CARD_REVIEW}`, `- TRDD-AAAA1111: design/tasks/${CARD_TODO}`, `- TRDD-0AL0B4Z0: design/tasks/${CARD_DEV}`]
    const ONE_LISTED = ['## Last commits (1)', '', '- c0ffee1 feat: the third']
    expectHandoff(w, file, 'auto', WORK_3, ONE_LISTED, true)
    // The file keeps the moment it was first written, and says when it was written again.
    const second = w.files.get(file)!
    expect(createdLine(second)).toBe(createdLine(first))
    expect(updatedLine(second).slice('updated: '.length)).not.toBe(createdLine(first).slice('created: '.length))
    // It was complete on the disk when the compaction was reached the second time.
    expect(w.compactions[1]!.complete).toEqual([file])
    // Dispatch 3 goes through. It is still that pending compaction, so still that file.
    w.engineAnswer = ENGINE_ANSWER
    await w.clock.advance(2_000)
    expect(await compact($, 'manual', 14)).toEqual(ENGINE_ANSWER)
    expect(handoffs(w)).toEqual([file])
    expect(saves(w)).toEqual([file, file, file])
    expectHandoff(w, file, 'manual', WORK_3, ONE_LISTED, true)
    // The same compaction dispatched once more. The name of its file holds the key of dispatch 1, so only what the
    // session saved last finds it; nothing is written.
    expect(await compact($, 'auto', 14)).toEqual(ENGINE_ANSWER)
    expect(saves(w)).toEqual([file, file, file])
    // That compaction went through, so the next dispatch is another compaction and gets a file of its own.
    await w.clock.advance(2_000)
    expect(await compact($, 'auto', 8)).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(2)
    expect(files[1]).toMatch(nameOf(await key12(w.session, 8, 'h-8')))
    expectHandoff(w, files[1]!, 'auto', WORK_3, ONE_LISTED)
    const rel = (path: string): string => `design/handoffs/${path.slice(DIR.length + 1)}`
    expect(handoffLines(w)).toEqual([
      `handoffs: saved ${rel(file)} before the compaction (trigger auto; TRDDs in work: 2; commits listed: 2; secret values masked: 0)`,
      `handoffs: updated ${rel(file)} before the compaction (trigger auto; TRDDs in work: 3; commits listed: 1; secret values masked: 0)`,
      `handoffs: updated ${rel(file)} before the compaction (trigger manual; TRDDs in work: 3; commits listed: 1; secret values masked: 0)`,
      `handoffs: ${rel(file)} already holds the handoff of this compaction (trigger auto); nothing written`,
      `handoffs: saved ${rel(files[1]!)} before the compaction (trigger auto; TRDDs in work: 3; commits listed: 1; secret values masked: 0)`,
    ])
  })

  test('a refused precompute is pending like any other; one that went through is not, and the compaction after it gets its own file', SLOW, async ($, on) => {
    const w = world(on)
    w.engineAnswer = REFUSED
    await start($)
    expect(await compact($, 'precompute', 6)).toEqual(REFUSED)
    await w.clock.advance(2_000)
    w.engineAnswer = ENGINE_ANSWER
    expect(await compact($, 'precompute', 8)).toEqual(ENGINE_ANSWER)
    expect(handoffs(w).length).toBe(1)
    expect(saves(w).length).toBe(2)
    await w.clock.advance(2_000)
    expect(await compact($, 'auto', 10)).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(2)
    expect(files[1]).toMatch(nameOf(await key12(w.session, 10, 'h-10')))
  })

  test('a compaction whose handoff already existed and that is then refused is pending too', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    expect(await compact($, 'precompute', 6)).toEqual(ENGINE_ANSWER)
    const file = handoffs(w)[0]!
    // The same compaction again: its handoff is on the disk, nothing is written. This time it is refused.
    w.engineAnswer = REFUSED
    expect(await compact($, 'auto', 6)).toEqual(REFUSED)
    expect(saves(w)).toEqual([file])
    // It comes back with more messages: the same file.
    await w.clock.advance(2_000)
    w.engineAnswer = ENGINE_ANSWER
    expect(await compact($, 'auto', 8)).toEqual(ENGINE_ANSWER)
    expect(handoffs(w)).toEqual([file])
    expect(saves(w)).toEqual([file, file])
    expect(updatedLine(w.files.get(file)!)).toMatch(/^updated: "\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}"$/)
  })

  test("what happens to a subagent's compaction changes nothing in what the session saved last", SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    expect(await compact($, 'auto', 4)).toEqual(ENGINE_ANSWER)
    // A subagent's compaction is refused: the session's own, which went through, is not pending for that.
    w.engineAnswer = REFUSED
    expect(await compact($, 'auto', 6, { agentId: 'agent-7' })).toEqual(REFUSED)
    await w.clock.advance(2_000)
    expect(await compact($, 'auto', 8)).toEqual(REFUSED)
    expect(handoffs(w).length).toBe(2)
    // The session's own is now pending, and a subagent's compaction that goes through does not end that.
    w.engineAnswer = ENGINE_ANSWER
    expect(await compact($, 'auto', 3, { agentId: 'agent-7' })).toEqual(ENGINE_ANSWER)
    await w.clock.advance(2_000)
    expect(await compact($, 'auto', 10)).toEqual(ENGINE_ANSWER)
    expect(handoffs(w).length).toBe(2)
    expect(saves(w).length).toBe(3)
  })

  // TRDD-TH0E6PR9. Seen red in a run of this test against the wiring of increment 2 (2026-11-18): at dispatch 3 the
  // one file on disk was written again, so the handoff of the compaction that happened at dispatch 2 was written over.
  test('a dispatch that goes through without a save ends the pending compaction: the next compaction gets its own file, and the handoff of the one that happened is not written over', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    w.engineAnswer = REFUSED
    await start($)
    // Dispatch 1: saved, then refused further down. The compaction is pending.
    expect(await compact($, 'auto', 11)).toEqual(REFUSED)
    const first = handoffs(w)
    expect(first.length).toBe(1)
    expect(first[0]).toMatch(nameOf(await key12(w.session, 11, 'h-11')))
    const kept = w.files.get(first[0]!)!
    // Dispatch 2: the pending compaction comes back, its handoff cannot be written, and it goes through. The file of
    // dispatch 1 is the only handoff the compaction that now happened has.
    await w.clock.advance(2_000)
    w.engineAnswer = ENGINE_ANSWER
    w.refuseWrite = (file) => (file.startsWith(`${DIR}/`) ? 'the disk is full' : undefined)
    expect(await compact($, 'auto', 13)).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(2)
    expect(handoffs(w)).toEqual(first)
    expect(w.files.get(first[0]!)).toBe(kept)
    // Dispatch 3: another compaction, and the write works again. The board moved in between.
    await w.clock.advance(2_000)
    w.refuseWrite = () => undefined
    w.files.set(`${TASKS}/${CARD_TODO}`, card('AAAA1111', 'testing'))
    expect(await compact($, 'auto', 6)).toEqual(ENGINE_ANSWER)
    // On disk after the sequence: two files. The first as dispatch 1 wrote it, to the byte; the second, of its own
    // name and key, written once.
    const files = handoffs(w)
    expect(files.length).toBe(2)
    expect(files[0]).toBe(first[0])
    expect(w.files.get(first[0]!)).toBe(kept)
    expect(files[1]).toMatch(nameOf(await key12(w.session, 6, 'h-6')))
    expect(saves(w)).toEqual([first[0], files[1]])
    const WORK_3 = ['## TRDDs in work (3)', '', `- TRDD-BBBB2222: design/tasks/${CARD_REVIEW}`, `- TRDD-AAAA1111: design/tasks/${CARD_TODO}`, `- TRDD-0AL0B4Z0: design/tasks/${CARD_DEV}`]
    expectHandoff(w, files[1]!, 'auto', WORK_3, TWO_LISTED)
    expect(w.files.get(files[1]!)).not.toContain('\nupdated: ')
    const rel = (path: string): string => `design/handoffs/${path.slice(DIR.length + 1)}`
    const lines = handoffLines(w)
    expect(lines.length).toBe(3)
    expect(lines[0]).toBe(`handoffs: saved ${rel(first[0]!)} before the compaction (trigger auto; TRDDs in work: 2; commits listed: 2; secret values masked: 0)`)
    expect(lines[1]!.startsWith('handoffs: the handoff could not be saved, the compaction goes on (trigger auto): ')).toBe(true)
    expect(lines[1]).toContain('the disk is full')
    expect(lines[2]).toBe(`handoffs: saved ${rel(files[1]!)} before the compaction (trigger auto; TRDDs in work: 3; commits listed: 2; secret values masked: 0)`)
  })

  test('a dispatch without a save that did not go through leaves the compaction pending: skipped by this mod or refused further down, its file is written again', SLOW, async ($, on) => {
    const w = world(on)
    w.engineAnswer = REFUSED
    await start($)
    expect(await compact($, 'auto', 11)).toEqual(REFUSED)
    const file = handoffs(w)[0]!
    w.refuseWrite = (path) => (path.startsWith(`${DIR}/`) ? 'the disk is full' : undefined)
    // A person's own /compact whose handoff cannot be written: skipped by this mod, never passed on.
    await w.clock.advance(2_000)
    expect(Object.keys(await compact($, 'manual', 12))).toEqual(['skip'])
    expect(w.compactions.length).toBe(1)
    // An automatic one whose handoff cannot be written: passed on, and refused further down.
    await w.clock.advance(2_000)
    expect(await compact($, 'auto', 14)).toEqual(REFUSED)
    expect(w.compactions.length).toBe(2)
    expect(saves(w)).toEqual([file])
    // The write works again and the compaction goes through: it is still that pending one, so still that file.
    await w.clock.advance(2_000)
    w.refuseWrite = () => undefined
    w.engineAnswer = ENGINE_ANSWER
    expect(await compact($, 'auto', 16)).toEqual(ENGINE_ANSWER)
    expect(handoffs(w)).toEqual([file])
    expect(saves(w)).toEqual([file, file])
    expect(updatedLine(w.files.get(file)!)).toMatch(/^updated: "\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}"$/)
  })

  test('a pending handoff that is gone from the disk is not written again: the dispatch gets a file of its own', SLOW, async ($, on) => {
    const w = world(on)
    w.engineAnswer = REFUSED
    await start($)
    expect(await compact($, 'auto', 5)).toEqual(REFUSED)
    const gone = handoffs(w)[0]!
    w.files.delete(gone)
    await w.clock.advance(2_000)
    w.engineAnswer = ENGINE_ANSWER
    expect(await compact($, 'auto', 7)).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expect(files[0]).toMatch(nameOf(await key12(w.session, 7, 'h-7')))
    expect(files[0]).not.toBe(gone)
    expect(w.files.get(files[0]!)).not.toContain('\nupdated: ')
    expect(w.compactions[1]!.complete).toEqual(files)
  })

  // TRDD-N1AFK0HX. The sequence of each path that passes a compaction on with no save of its own: a compaction saved
  // and refused further down (pending), then a dispatch on that path that goes through, then another compaction. The
  // handoff of the compaction that happened at dispatch 2 is the file of dispatch 1: it must stay as it was, and the
  // compaction of dispatch 3 must get a file of its own. `onPath` sets the path up for dispatch 2, `offPath` ends it.
  async function pendingThenPassedOn(w: World, $: any, onPath: () => Promise<void>, offPath: () => void): Promise<void> {
    w.engineAnswer = REFUSED
    await start($)
    expect(await compact($, 'auto', 11)).toEqual(REFUSED)
    const first = handoffs(w)
    expect(first.length).toBe(1)
    const kept = w.files.get(first[0]!)!
    await w.clock.advance(2_000)
    w.engineAnswer = ENGINE_ANSWER
    await onPath()
    expect(await compact($, 'auto', 13)).toEqual(ENGINE_ANSWER)
    // Dispatch 2 went through and wrote nothing.
    expect(w.compactions.length).toBe(2)
    expect(saves(w)).toEqual(first)
    await w.clock.advance(2_000)
    offPath()
    expect(await compact($, 'auto', 6)).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expect(files.length).toBe(2)
    expect(files[0]).toBe(first[0])
    expect(w.files.get(first[0]!)).toBe(kept)
    expect(files[1]).toMatch(nameOf(await key12(w.session, 6, 'h-6')))
    expect(saves(w)).toEqual([first[0], files[1]])
    expect(w.files.get(files[1]!)).not.toContain('\nupdated: ')
  }

  test('a dispatch passed on by the catch handler ends the pending compaction: the next compaction gets its own file, and the handoff of the one that happened is not written over', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    await pendingThenPassedOn(
      w,
      $,
      async () => {
        // The save switch cannot be read: the hook throws before its save, and its catch handler passes it on.
        w.refuseStoreGet = (key) => (key === keyFor(SAVE) ? 'the store is locked' : undefined)
      },
      () => {
        w.refuseStoreGet = () => undefined
      },
    )
    expect(handoffLines(w).filter((line) => line.startsWith('handoffs: the hook failed before it passed the compaction on')).length).toBe(1)
  })

  // TRDD-5AXZ03WK. The catch handler could not finish: its own line read a switch from the store that failed the hook,
  // or the session id could not be read. It now passes the compaction on all the same, by its own rule. Here the debug
  // switch can never be read: the save's own line throws after the save, and so does the line of the catch handler. The
  // handler still marks that save pending when the compaction is refused, so it comes back into the same file.
  test('a catch handler whose line cannot be raised still passes the compaction on by its own rule: a refused save comes back into the same file', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    w.engineAnswer = REFUSED
    await start($)
    w.refuseStoreGet = (key) => (key === keyFor(DEBUG) ? 'the store is locked' : undefined)
    expect(await compact($, 'auto', 11)).toEqual(REFUSED)
    const file = handoffs(w)[0]!
    await w.clock.advance(2_000)
    w.engineAnswer = ENGINE_ANSWER
    w.refuseStoreGet = () => undefined
    expect(await compact($, 'auto', 13)).toEqual(ENGINE_ANSWER)
    expect(handoffs(w)).toEqual([file])
    expect(saves(w)).toEqual([file, file])
  })

  // A session that is not known has every pending mark cleared, so the next compaction of the session gets a file of
  // its own.
  test('a catch handler that cannot read the session id still ends the pending compaction: the next compaction gets its own file', SLOW, async ($, on) => {
    const w = world(on)
    await pendingThenPassedOn(
      w,
      $,
      async () => {
        w.refuseStoreGet = (key) => (key === keyFor(SAVE) ? 'the store is locked' : undefined)
        w.sessionDeny = 'the session has no id'
      },
      () => {
        w.refuseStoreGet = () => undefined
        w.sessionDeny = undefined
      },
    )
  })

  test('a dispatch passed on while handoffs.save is off ends the pending compaction: with the switch on again, the next compaction gets its own file', SLOW, async ($, on) => {
    const w = world(on)
    await pendingThenPassedOn(
      w,
      $,
      async () => {
        w.store.set(keyFor(SAVE), await signed(SAVE, false, 5_000))
      },
      () => {
        // No value: the switch is at its default, on.
        w.store.delete(keyFor(SAVE))
      },
    )
  })

  // A session's root is read at every dispatch, and a live session's root can change between two (TRDD-IQZ5MOOG): the
  // generated types of Claude Code 2.1.358 say that $.session.root() answers "where it started, or where `/cd`, a host's
  // directory change or a worktree move took it" (.claude-plugin/types/claude-code/index.d.ts, session.root). So this path
  // is one a live session can take: a /cd to the home folder between two compactions, and back.
  test('a dispatch passed on because the session has no project folder ends the pending compaction: back in the project, the next compaction gets its own file', SLOW, async ($, on) => {
    const w = world(on)
    await pendingThenPassedOn(
      w,
      $,
      async () => {
        w.root = HOME
        w.repoRoot = null
      },
      () => {
        w.root = ROOT
        w.repoRoot = ROOT
      },
    )
  })

  test("a subagent's compaction passed on while handoffs.save is off does not end the session's pending compaction: its next dispatch is written into the same file", SLOW, async ($, on) => {
    const w = world(on)
    w.engineAnswer = REFUSED
    await start($)
    expect(await compact($, 'auto', 11)).toEqual(REFUSED)
    const file = handoffs(w)[0]!
    w.engineAnswer = ENGINE_ANSWER
    w.store.set(keyFor(SAVE), await signed(SAVE, false, 5_000))
    expect(await compact($, 'auto', 3, { agentId: 'agent-7' })).toEqual(ENGINE_ANSWER)
    w.store.delete(keyFor(SAVE))
    await w.clock.advance(2_000)
    expect(await compact($, 'auto', 13)).toEqual(ENGINE_ANSWER)
    expect(handoffs(w)).toEqual([file])
    expect(saves(w)).toEqual([file, file])
    expect(updatedLine(w.files.get(file)!)).toMatch(/^updated: "\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}"$/)
  })

  // TRDD-OJJB1BE8. The save of dispatch 2 UPDATES the file of a pending compaction, whose name holds the key of
  // dispatch 1, and then the first read of the debug switch, the one of the save's own line, is refused: the hook
  // throws after the save, and its catch handler passes the compaction on. Dispatch 3 is that same compaction once
  // more. The memory must hold the key of dispatch 2 for dispatch 3 to find the file; with the save recorded after
  // the debug lines it held the key of dispatch 1, its mark was cleared by the catch handler, and dispatch 3 wrote a
  // second file. Only the write list shows it in every order, so that is what is asserted.
  test('a debug line that throws after a save leaves the memory of that save right: the same compaction dispatched again writes nothing', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    w.engineAnswer = REFUSED
    await start($)
    expect(await compact($, 'auto', 11)).toEqual(REFUSED)
    const file = handoffs(w)[0]!
    // The debug file of dispatch 1 is written after the event returned, and that write reads the switch too.
    for (let i = 0; i < 20; i++) await w.clock.settle()
    await w.clock.advance(2_000)
    w.engineAnswer = ENGINE_ANSWER
    let refuseOnce = true
    w.refuseStoreGet = (key) => {
      if (key !== keyFor(DEBUG) || !refuseOnce) return undefined
      refuseOnce = false
      return 'the store is locked'
    }
    expect(await compact($, 'auto', 13)).toEqual(ENGINE_ANSWER)
    expect(refuseOnce).toBe(false)
    expect(w.compactions.length).toBe(2)
    expect(saves(w)).toEqual([file, file])
    // The save's own line was not raised; the catch handler's was.
    const lines = handoffLines(w)
    expect(lines.some((line) => line.startsWith('handoffs: updated '))).toBe(false)
    expect(lines.filter((line) => line.startsWith('handoffs: the hook failed before it passed the compaction on')).length).toBe(1)
    expect(await compact($, 'auto', 13)).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(3)
    expect(handoffs(w)).toEqual([file])
    expect(saves(w)).toEqual([file, file])
  })

  // TRDD-SY0JLBZ3. Dispatch 1 saves its handoff, then the read of the debug switch for its own line is refused: the
  // hook throws after the save, and its catch handler passes the compaction on, which is refused further down. The
  // save of that compaction must be marked pending, so dispatch 2, the same compaction coming back with more messages,
  // updates the first file and writes no second one.
  test('a save written before the hook threw is marked pending when the compaction is then refused: it comes back into the same file', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    w.engineAnswer = REFUSED
    await start($)
    let refuseOnce = true
    w.refuseStoreGet = (key) => {
      if (key !== keyFor(DEBUG) || !refuseOnce) return undefined
      refuseOnce = false
      return 'the store is locked'
    }
    expect(await compact($, 'auto', 11)).toEqual(REFUSED)
    expect(refuseOnce).toBe(false)
    const file = handoffs(w)[0]!
    expect(file).toMatch(nameOf(await key12(w.session, 11, 'h-11')))
    for (let i = 0; i < 20; i++) await w.clock.settle()
    await w.clock.advance(2_000)
    w.engineAnswer = ENGINE_ANSWER
    expect(await compact($, 'auto', 13)).toEqual(ENGINE_ANSWER)
    expect(handoffs(w)).toEqual([file])
    expect(saves(w)).toEqual([file, file])
    expect(updatedLine(w.files.get(file)!)).toMatch(/^updated: "\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}"$/)
  })
})

// TRDD-WU4BZ4F6. The real paths of the save, as the drafts mod has them tested: realPathOf (../real-path.ts) follows
// every link, and a stat that cannot be had fails the save. The stub of fs.stat answers what `realPaths`,
// `statDeny` and `unresolved` say.
describe('handoffs: real paths', () => {
  const LINK = '/link/to/home'

  test("a session root that is a link to the home folder is no project: nothing is written, nothing is asked, and the compaction is passed on, also a person's own", SLOW, async ($, on) => {
    const w = world(on)
    w.root = LINK
    w.repoRoot = null
    w.realPaths.set(LINK, HOME)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    expect(w.writes).toEqual([])
    expect(w.listed).toEqual([])
    expect(w.processCalls).toEqual([])
  })

  test('a repository root that is a link to the home folder is not the base: the handoff goes under the session root, and git is not asked', SLOW, async ($, on) => {
    const w = world(on)
    w.root = `${LINK}/notes`
    w.repoRoot = LINK
    w.realPaths.set(LINK, HOME)
    w.realPaths.set(`${LINK}/notes`, `${HOME}/notes`)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const written = w.writes.map((write) => write.path)
    expect(written.length).toBe(1)
    expect(written[0]!.startsWith(`${LINK}/notes/design/handoffs/`)).toBe(true)
    expect(w.processCalls).toEqual([])
    expect(w.writes[0]!.text).toContain('\n## Last commits (0)\n\nNot read: this project is no git repository.\n')
  })

  test("a stat that is refused fails the save loudly: a person's /compact is skipped with the reason, any other goes on with the failure on a line for the person, and nothing is written", SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    w.statDeny = 'a hook refused fs.stat'
    await start($)
    const out = await compact($, 'manual')
    expect(Object.keys(out)).toEqual(['skip'])
    expect(out.skip.startsWith('Not compacted: the handoff of this compaction could not be saved (')).toBe(true)
    expect(out.skip).toContain('a hook refused fs.stat')
    expect(w.compactions).toEqual([])
    expect(await compact($, 'auto', 5)).toEqual(ENGINE_ANSWER)
    expect(w.compactions.length).toBe(1)
    expect(saves(w)).toEqual([])
    const lines = handoffLines(w)
    expect(lines.length).toBe(2)
    expect(lines[1]!.startsWith('handoffs: the handoff could not be saved, the compaction goes on (trigger auto): ')).toBe(true)
    expect(lines[1]).toContain('a hook refused fs.stat')
  })

  test("a path that resolves to no real path fails the save loudly too: a person's /compact is skipped and says which path", SLOW, async ($, on) => {
    const w = world(on)
    w.unresolved.add(ROOT)
    await start($)
    expect(await compact($, 'manual')).toEqual({ skip: 'Not compacted: the handoff of this compaction could not be saved (/work/proj cannot be resolved to a real path).' })
    expect(w.compactions).toEqual([])
    expect(w.writes).toEqual([])
  })
})

describe('handoffs: the debug log', () => {
  // TRDD-DCAM2WGC. The line of a save holds counts, a file name under the base and the trigger: nothing in it comes
  // from outside, so nothing in it can be masked. The line of this mod that carries outside text is the reason git
  // gave. So the save of this test has a git that failed and wrote a path under the home folder and a secret: both
  // lines go to both places, and neither place holds the path or the secret.
  test('with handoffs.debug-log on the lines of a save go to the debug output and to the file of the mod, and what git wrote is masked in both: the home folder and a secret', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    board(w)
    w.git = ran(128, '', `fatal: unable to read ${HOME}/proj/.git/config with ${GITHUB}`)
    await start($)
    await compact($, 'manual')
    const files = handoffs(w)
    expect(files.length).toBe(1)
    const unread = 'handoffs: the last commits could not be read, so the handoff is written without them: git exited with 128: fatal: unable to read ~/proj/.git/config with [REDACTED:github-token]'
    const saved = `handoffs: saved design/handoffs/${files[0]!.slice(DIR.length + 1)} before the compaction (trigger manual; TRDDs in work: 2; commits not read; secret values masked: 0)`
    expect(handoffLines(w)).toEqual([unread, saved])
    for (const line of [unread, saved]) expect(w.logSinks[w.logs.indexOf(line)]).toBe('debug')
    // The file of the mod gets one line per event, each written after the event returned.
    await until(w, 'both lines were written to the debug file', () => (w.files.get(LOG) ?? '').split('\n').length === 3)
    expect(w.files.get(LOG)!.replace(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z /gm, '')).toBe(`handoffs ${unread}\nhandoffs ${saved}\n`)
    expect(dataWrites(w)).toEqual([LOG, LOG])
    // Neither the secret nor the home folder is in any line raised or in any file written, the handoff included.
    for (const text of [...w.logs, ...w.files.values()]) {
      expect(text).not.toContain(GITHUB)
      expect(text).not.toContain(HOME)
    }
  })

  test('with handoffs.debug-log off, its default, no debug line is raised and no file is written, whatever happened', SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    w.git = { deny: 'git: command not found' }
    await start($)
    await compact($, 'manual')
    await compact($, 'auto', 4, { agentId: 'agent-7' })
    for (let i = 0; i < 20; i++) await w.clock.settle()
    expect(handoffLines(w)).toEqual([])
    expect(dataWrites(w)).toEqual([])
  })

  // TRDD-EQ4X0XL3: a handoff that could not be saved before a compaction is told to the person in one line, whoever
  // started the compaction: a person's own /compact is skipped with the reason, any other trigger goes on with this line.
  test('with the default switches a save that fails on trigger auto gives the person one masked line, and no file is written', SLOW, async ($, on) => {
    const w = world(on)
    board(w)
    await start($)
    w.refuseWrite = (file) => (file.startsWith(`${DIR}/`) ? `the disk is full at ${HOME}/proj` : undefined)
    expect(await compact($, 'auto', 6)).toEqual(ENGINE_ANSWER)
    for (let i = 0; i < 20; i++) await w.clock.settle()
    const lines = handoffLines(w)
    expect(lines).toEqual([`handoffs: the handoff could not be saved, the compaction goes on (trigger auto): ${PLUGIN}: $.fs.write: the disk is full at ~/proj`])
    expect(w.logSinks[w.logs.indexOf(lines[0]!)]).not.toBe('debug')
    expect(dataWrites(w)).toEqual([])
    expect(handoffs(w)).toEqual([])
  })
})

describe('handoffs: the bounded reading of the tasks folder', () => {
  /** `count` TRDD files, each in dev, numbered so that a higher number is a newer name. */
  function manyCards(w: World, count: number): string[] {
    const names: string[] = []
    for (let i = 1; i <= count; i++) {
      const name = `TRDD-2026${String(1000 + i)}_000000+0100-${String(i).padStart(8, '0')}-card.md`
      names.push(name)
      w.files.set(`${TASKS}/${name}`, card(String(i).padStart(8, '0'), 'dev'))
    }
    return names
  }

  test('no read starts once the time cap has passed: the newest files are read, and the handoff says its list is partial', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(DEBUG)]: await signed(DEBUG, true, 5_000) })
    const names = manyCards(w, 10)
    // Each read takes 600 ms of the engine's clock: reads start at 0, 600, 1200 and 1800 ms, and none after 2000.
    w.readCostMs = 600
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.reads.filter((read) => read.path.startsWith(`${TASKS}/`)).map((read) => read.path)).toEqual([names[9], names[8], names[7], names[6]].map((name) => `${TASKS}/${name}`))
    const files = handoffs(w)
    expect(files.length).toBe(1)
    expectHandoff(
      w,
      files[0]!,
      'manual',
      [
        '## TRDDs in work (4)',
        '',
        ...[names[6], names[7], names[8], names[9]].map((name) => `- TRDD-${name!.slice(26, 34)}: design/tasks/${name}`),
        '',
        'This list is partial: 6 TRDD files of design/tasks were not read (at most 500 files, 2000 ms and the first 4096 bytes of each are read), so a TRDD in work can be missing from it.',
        '',
        `The files are read newest first, and the oldest one read is design/tasks/${names[6]}: a TRDD in work in an older file is not listed.`,
      ],
      TWO_LISTED,
    )
    expect(handoffLines(w)).toEqual([`handoffs: saved design/handoffs/${files[0]!.slice(DIR.length + 1)} before the compaction (trigger manual; TRDDs in work: 4; TRDD files not read: 6; commits listed: 2; secret values masked: 0)`])
  })

  test('at most 500 files are read, the newest: the one left out is counted, and the handoff says its list is partial', SLOW, async ($, on) => {
    const w = world(on)
    const names = manyCards(w, 501)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const read = w.reads.filter((entry) => entry.path.startsWith(`${TASKS}/`)).map((entry) => entry.path)
    expect(read.length).toBe(500)
    expect(read[0]).toBe(`${TASKS}/${names[500]}`)
    expect(read.includes(`${TASKS}/${names[0]}`)).toBe(false)
    const text = w.files.get(handoffs(w)[0]!)!
    expect(text).toContain('## TRDDs in work (500)')
    expect(text).toContain('\nThis list is partial: 1 TRDD file of design/tasks was not read (at most 500 files, 2000 ms and the first 4096 bytes of each are read), so a TRDD in work can be missing from it.\n')
    // TRDD-VLYRJJ78: the oldest file read is named, so the reader knows which TRDDs the list cannot hold.
    expect(text).toContain(`\nThe files are read newest first, and the oldest one read is design/tasks/${names[1]}: a TRDD in work in an older file is not listed.\n`)
    expect(text).not.toContain(`design/tasks/${names[0]}`)
  })

  test('a frontmatter longer than the head that is read is counted as not read, never as not in work', SLOW, async ($, on) => {
    const w = world(on)
    const name = 'TRDD-20261118_000000+0100-LONG0001-a-long-head.md'
    w.files.set(`${TASKS}/${name}`, ['---', 'trdd-id: LONG0001', `title: ${'t'.repeat(5000)}`, 'column: dev', '---', '', 'body', ''].join('\n'))
    w.files.set(`${TASKS}/${CARD_TODO}`, card('AAAA1111', 'todo'))
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    const files = handoffs(w)
    expectHandoff(
      w,
      files[0]!,
      'manual',
      [
        '## TRDDs in work (0)',
        '',
        'No TRDD in a work column (verify_assumptions, plan, dispatch, dev, testing, ai_review, human_review) is among the files of design/tasks that were read.',
        '',
        'This list is partial: 1 TRDD file of design/tasks was not read (at most 500 files, 2000 ms and the first 4096 bytes of each are read), so a TRDD in work can be missing from it.',
      ],
      TWO_LISTED,
    )
  })

  test('a folder of 200 TRDD files is read whole within the caps', SLOW, async ($, on) => {
    const w = world(on)
    manyCards(w, 200)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.reads.filter((read) => read.path.startsWith(`${TASKS}/`)).length).toBe(200)
    const text = w.files.get(handoffs(w)[0]!)!
    expect(text).toContain('## TRDDs in work (200)')
    expect(text).not.toContain('This list is partial')
    expect(handoffs(w).length).toBe(1)
  })
})

// TRDD-E5UTGA3X, decided 2026-12-26: one git grep finds the TRDD files with a line that puts them in a work column, and
// only their heads are read; with no answer it can take, every head is read as in the block above.
describe('handoffs: the git grep filter of the tasks folder', () => {
  const tasksRead = (w: World): unknown[] => w.reads.filter((read) => String(read.path).startsWith(`${TASKS}/`)).map((read) => read.path)
  const PATTERN = '^column:[[:space:]]*(verify_assumptions|plan|dispatch|dev|testing|ai_review|human_review)[[:space:]]*$'

  test('one git grep in the tasks folder finds the files in work, and only their heads are read', SLOW, async ($, on) => {
    const w = world(on)
    w.grep = 'board'
    board(w)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.grepCalls).toEqual([{ argv: ['git', 'grep', '--no-index', '--max-depth', '0', '-l', '-E', PATTERN, '--', '.'], cwd: TASKS, timeoutMs: 2000 }])
    // The todo card holds no such line; the file that is no TRDD and the link are not read either.
    expect(tasksRead(w)).toEqual([CARD_DEV, CARD_REVIEW].map((name) => `${TASKS}/${name}`))
    expectHandoff(w, handoffs(w)[0]!, 'manual', BOARD_WORK, TWO_LISTED)
  })

  // TRDD-F3A04NRW point 10: with design/ a link, git finds nothing through a pathspec that crosses the link (exit 1), and
  // the handoff said that no TRDD was in work. Run in the tasks folder, the process starts where the link leads.
  test('with design/ a link, the cards in work are still found', SLOW, async ($, on) => {
    const w = world(on)
    w.grep = 'board'
    w.designLinked = true
    board(w)
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.grepCalls.map((call) => call.cwd)).toEqual([TASKS])
    expect(tasksRead(w)).toEqual([CARD_DEV, CARD_REVIEW].map((name) => `${TASKS}/${name}`))
    expectHandoff(w, handoffs(w)[0]!, 'manual', BOARD_WORK, TWO_LISTED)
  })

  test('a card in work past the cap of 500 files is found, and the list is whole', SLOW, async ($, on) => {
    const w = world(on)
    w.grep = 'board'
    const oldest = 'TRDD-20260101_000000+0100-OLDWORK1-old.md'
    w.files.set(`${TASKS}/${oldest}`, card('OLDWORK1', 'dev'))
    for (let i = 1; i <= 520; i++) w.files.set(`${TASKS}/TRDD-2026${String(1000 + i)}_000000+0100-${String(i).padStart(8, '0')}-card.md`, card(String(i).padStart(8, '0'), 'todo'))
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(tasksRead(w)).toEqual([`${TASKS}/${oldest}`])
    const text = w.files.get(handoffs(w)[0]!)!
    expect(text).toContain(`## TRDDs in work (1)\n\n- TRDD-OLDWORK1: design/tasks/${oldest}`)
    expect(text).not.toContain('This list is partial')
  })

  test('a hit whose column line is in the body, not the frontmatter, is read and left out', SLOW, async ($, on) => {
    const w = world(on)
    w.grep = 'board'
    const name = 'TRDD-20261118_000000+0100-BODY0001-a-body.md'
    w.files.set(`${TASKS}/${name}`, ['---', 'trdd-id: BODY0001', 'column: todo', '---', '', 'column: dev', ''].join('\n'))
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(tasksRead(w)).toEqual([`${TASKS}/${name}`])
    expect(w.files.get(handoffs(w)[0]!)!).toContain('## TRDDs in work (0)')
  })

  test('no hit: no head is read, and the list is whole', SLOW, async ($, on) => {
    const w = world(on)
    w.grep = 'board'
    w.files.set(`${TASKS}/${CARD_TODO}`, card('AAAA1111', 'todo'))
    await start($)
    expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
    expect(w.grepCalls.length).toBe(1)
    expect(tasksRead(w)).toEqual([])
    const text = w.files.get(handoffs(w)[0]!)!
    expect(text).toContain('## TRDDs in work (0)')
    expect(text).not.toContain('This list is partial')
  })

  const fallbacks: Array<[string, World['grep']]> = [
    ['git cannot start', { deny: 'git cannot start: spawn git ENOENT' }],
    ['git fails', ran(128, '', 'fatal: not a git repository')],
    ['its answer is cut', { value: { ...ran(0, `design/tasks/${CARD_DEV}\n`).value, isStdoutTruncated: true } }],
  ]
  for (const [why, answer] of fallbacks) {
    test(`when ${why}, every head is read as before`, SLOW, async ($, on) => {
      const w = world(on)
      w.grep = answer
      board(w)
      await start($)
      expect(await compact($, 'manual')).toEqual(ENGINE_ANSWER)
      expect(w.grepCalls.length).toBe(1)
      expect(tasksRead(w)).toEqual([CARD_DEV, CARD_TODO, CARD_REVIEW].map((name) => `${TASKS}/${name}`))
      expectHandoff(w, handoffs(w)[0]!, 'manual', BOARD_WORK, TWO_LISTED)
    })
  }
})
