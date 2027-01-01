// Wiring tests of the plugin-setup I/O of the bundles and deps functions (hooks/plugin-setup/register.ts, TRDD-P0F9IGRW
// increments 5b and 5d). Each test starts a session through hooks/index.ts, which runs the setup on a timer
// (hooks/plugin-setup/start.ts), lets the setup run to its end (./plugin-setup-world.ts fire), and reads what the setup
// asked of the host: every $.process.run (argv, cwd, env, timeout), every $.fs.write, and its ui.log lines. The shims and
// the rules are switched off here; plugin-setup-rules-io.test.ts tests them. Each logs assertion writes the lines as
// the setup reports them ("bundles: none", the report's lines), and seen() turns them into what index.ts logs.
//
// Nothing on disk is touched and nothing runs: the kit answers every $ call with the stubs below, so DATA is a path in
// this file's own maps, and the win32 tests check argv shapes only (nothing ran on Windows). The rejections the stubs
// give end as the host's do (measured on Claude Code 2.1.332, 2026-11-28); the kit puts "<plugin>: $.<call>: " in front
// of each. Every expected argv and line is written out, never built from a constant of the mod, so a changed command or
// text turns these red.
// cspell:ignore sysname argvs
import { expect, mock, test } from 'claude-code/testing'

import { answerSetupHost, fire, seen, untilDone, type SetupHost } from './plugin-setup-world'
import { SLOW } from './slow'

const PLUGIN = '3-pillars-tasks-management'
const NOW = Date.UTC(2026, 10, 28, 12, 0, 0)
const DATA = '/home/u/.claude/plugins/data/3-pillars-tasks-management-inline'
const LOCK = `${DATA}/.install.lock`
const ABI = `${DATA}/.node-abi`
const SRC = `${DATA}/.src-version`
const NATIVE = `${DATA}/node_modules/better-sqlite3/build/Release/better_sqlite3.node`
const NODE = '/opt/homebrew/bin/node'
const NODE22 = '/opt/homebrew/opt/node@22/bin/node'
const NPM = '/opt/homebrew/bin/npm'
const PATH = '/usr/local/bin:/opt/homebrew/bin:/usr/bin'
const PROBE = 'const v = process.versions; v.node.split(".")[0] + " " + v.modules'
// The install lock scripts and the step runner of logic.ts (DEPS_LOCK_TAKE, DEPS_LOCK_FREE, DEPS_STEP_RUN), each told by
// a phrase of its own text, as plugin-setup-rules-io.test.ts tells the rules scripts, and written in the expected argv as
// TAKE, FREE and RUN. tests/plugin-setup-scripts.test.mjs runs the scripts themselves on real folders.
const SCRIPTS: ReadonlyArray<[string, string]> = [
  ['TAKE', 'and its step are not running'],
  ['FREE', 'holds no record of this session at release'],
  ['RUN', 'const [lock, token, cmd, ...args] = process.argv.slice(1)'],
]
const tagOf = (script: string): string => SCRIPTS.find(([, phrase]) => script.includes(phrase))?.[0] ?? script
// The token the take answers here, and the argv of a take, a release and a step as runDeps runs them.
const TOKEN = 'a'.repeat(32)
const TAKEN = ['/opt/homebrew/bin/node', '-e', 'TAKE', LOCK, '4242', '600000']
const FREED = ['/opt/homebrew/bin/node', '-e', 'FREE', LOCK, TOKEN]
const step = (...argv: string[]): string[] => ['/opt/homebrew/bin/node', '-e', 'RUN', LOCK, TOKEN, ...argv]
const BUNDLES = ['bin/lib/card-graph.mjs', 'bin/lib/prrdgrep.mjs', 'bin/lib/specgrep.mjs', 'bin/lib/trddgrep.mjs']
const PKG = '{"name":"fixture","dependencies":{"better-sqlite3":"12.11.1"}}\n'
const LOCKFILE = '{"name":"fixture","lockfileVersion":3}\n'
// cksum of PKG then LOCKFILE, as `printf '%s%s' "$PKG" "$LOCKFILE" | cksum` printed it (2026-11-28).
const STAMP = '20356216 102'
// CLAUDE_PID: the Claude Code process the install lock's owner record names (DEPS_LOCK_TAKE in logic.ts).
const PID = '4242'
const HOOK_ENV = { CLAUDE_PLUGIN_DATA: DATA, CLAUDE_PROJECT_DIR: '/work', CLAUDE_CODE_SESSION_ID: 'sess-1', CLAUDE_PID: PID }
const LONG = 600_000
const SHORT = 15_000
// The way back that the line for a bundle that is not there gives (TRDD-0IKZJBOO Design 6 and 7), and its last sentence,
// written out; the line for trddgrep.mjs missing, which most rows here see.
const WAY_BACK =
  'uninstall the plugin with `claude plugin uninstall 3-pillars-tasks-management --scope <scope> --keep-data` (--keep-data keeps its data folder), ' +
  'then install it again with `claude plugin install 3-pillars-tasks-management --scope <scope>`, where <scope> is the scope it is installed in: user, project or local ' +
  '(`claude plugin list` shows it). An update brings nothing back at the same version.'
const REBUILD = ' Somebody who changed the source rebuilds it with /3-pillars-tasks-management:rebuild-binaries.'
const TRDD_LINE = `${PLUGIN} setup: bin/lib/trddgrep.mjs is missing, so the tools that need it cannot run. To get it back, ${WAY_BACK}${REBUILD}`
const CONFIG = {
  schema: 2,
  plugin: PLUGIN,
  bundles: { '*': BUNDLES },
  rebuildSkill: 'rebuild-binaries',
  deps: {
    manifests: ['package.json', 'package-lock.json'],
    packages: [{ name: 'better-sqlite3', check: 'node_modules/better-sqlite3/build/Release/better_sqlite3.node' }],
    steps: [
      { argv: ['npm', 'ci', '--omit=dev', '--silent'], cwd: '.' },
      { argv: ['npm', 'run', 'install', '--silent'], cwd: 'node_modules/better-sqlite3' },
    ],
    node: { min: 22, max: 26 },
    abiStamp: '.node-abi',
    lockStamp: '.src-version',
    lock: { dir: '.install.lock', staleMs: 600000, waitMs: 60000 },
  },
  rules: { groups: [], tokens: {} },
  shims: { from: 'bin', dir: 'bin' },
}

type Run = { argv: string[]; cwd: string | undefined; env: Record<string, string> | undefined; timeoutMs: number | undefined }
type Answer = { exitCode: number; stdout?: string; stderr?: string } | { deny: string }
// The frame of every run here (./plugin-setup-world.ts answerSetupHost): the shims, the rules and path switched off, and the end.
const FRAME = ['plugin-setup: shims: off', 'plugin-setup: rules: off', 'plugin-setup: path: off', 'plugin-setup: done']
type World = SetupHost & {
  os: 'posix' | 'win32'
  /** The plugin root, learned from the setup's first read of setup.config.json ($.plugin.root, the folder the kit runs in). */
  root: string
  /** Files under the root, by their path relative to it with / separators. */
  rootFiles: Map<string, string>
  /** Every other file, by its absolute path. */
  files: Map<string, string>
  /** Folders (the install lock), by absolute path, to their mtime. */
  dirs: Map<string, number>
  /** A Node's path to what its probe prints. */
  nodes: Map<string, string>
  /** A folder's path to the names $.fs.list answers. */
  lists: Map<string, string[]>
  /** A refused look: the text the stat is denied with, or undefined. */
  refuse: (w: World, path: string) => string | undefined
  env: Record<string, string>
  machine: { sysname: string; machine: string }
  hookEnv: Record<string, string> | { deny: string }
  /** What $.session.cwd() answers: the session folder, or the text it is denied with. */
  cwd: string | { deny: string }
  native: string
  abi: string
  /** Answers a command that is neither a probe nor a lock script: the step the step runner starts. */
  answer: (w: World, argv: string[]) => Answer
  /** At this take of the lock the lock is gone and the ABI stamp current: the session it waited for finished the install. */
  holderDoneAt: number
  takes: number
  /** Why DEPS_LOCK_TAKE breaks the lock it finds held (the reason its note gives), or null while the holder is live. */
  stale: string | null
  /** The step runner finds the lock taken by another session: it exits 4 and runs nothing, and the release leaves the lock. */
  lost: boolean
  /** What DEPS_LOCK_TAKE and DEPS_LOCK_FREE fail with (the reason alone on stderr), or null. */
  takeFails: string | null
  freeFails: string | null
  runs: Run[]
  writes: { path: string; text: string }[]
}

const sepOf = (w: World): string => (w.os === 'win32' ? '\\' : '/')

/** The path relative to the plugin root, with / separators; null for a path outside it. */
function relOf(w: World, path: string): string | null {
  const prefix = `${w.root}${sepOf(w)}`
  return w.root !== '' && path.startsWith(prefix) ? path.slice(prefix.length).split('\\').join('/') : null
}

function textOf(w: World, path: string): string | undefined {
  const rel = relOf(w, path)
  if (rel !== null) return w.rootFiles.get(rel)
  return w.files.get(path) ?? (w.nodes.has(path) ? '#!node' : undefined)
}

/**
 * The path a $.fs call names. WHY the cut: the kit, running on POSIX, takes a win32 path for a relative one and puts the
 * plugin root, the folder the kit runs in, in front of it (measured 2026-11-28: "<stage>/C:\Program Files\nodejs\node.exe").
 * The host on Windows gets the path as the mod wrote it, so the win32 world looks it up without that prefix.
 */
function pathOf(w: World, e: { path: unknown }): string {
  const path = String(e.path)
  const drive = path.search(/[A-Za-z]:\\/)
  return w.os === 'win32' && drive > 0 ? path.slice(drive) : path
}

const missing = (path: string): { deny: string } => ({ deny: `${path} failed: ENOENT` })
const ran = (exitCode: number, stdout = '', stderr = ''): { value: Record<string, unknown> } => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } })

/** npm exits 0, and its install step builds the native module. */
function defaultAnswer(w: World, argv: string[]): Answer {
  if (argv.includes('install')) w.files.set(w.native, 'module')
  return { exitCode: 0 }
}

/** A Mac with every bundle built and the extra dependencies installed for the one Node there, Node 26 (ABI 147). */
function world(on: any): World {
  const w: World = {
    os: 'posix',
    root: '',
    rootFiles: new Map([['setup.config.json', JSON.stringify(CONFIG)], ...BUNDLES.map((b): [string, string] => [b, 'bundle']), ['package.json', PKG], ['package-lock.json', LOCKFILE]]),
    files: new Map([[NPM, '#!npm'], [ABI, '147\n'], [SRC, `${STAMP}\n`], [NATIVE, 'module']]),
    dirs: new Map(),
    nodes: new Map([[NODE, '26 147']]),
    lists: new Map(),
    refuse: () => undefined,
    env: { PATH, HOME: '/home/u' },
    machine: { sysname: 'Darwin', machine: 'arm64' },
    hookEnv: HOOK_ENV,
    cwd: '/work',
    native: NATIVE,
    abi: ABI,
    answer: defaultAnswer,
    holderDoneAt: 0,
    takes: 0,
    stale: null,
    lost: false,
    takeFails: null,
    freeFails: null,
    runs: [],
    writes: [],
    logs: [],
    said: [],
    frame: [],
    ticks: [],
    // WHY the shims, the rules and path off: this file tests the bundles and deps; plugin-setup-rules-io.test.ts tests those
    // three (path, TRDD-20HF9816, puts the folder of the shims on PATH).
    off: new Set(['plugin-setup.shims', 'plugin-setup.rules', 'plugin-setup.path']),
    clock: mock.clock(on, { now: NOW }),
  }
  on('session.start', () => ({ cwd: '/work' }))
  on('session.machine', () => ({ value: { sysname: w.machine.sysname, release: '25.0.0', machine: w.machine.machine, packageManagers: [], runtimes: [] } }))
  on('session.cwd', () => (typeof w.cwd === 'string' ? { value: w.cwd } : { deny: w.cwd.deny }))
  on('process.hookEnv', () => ('deny' in w.hookEnv ? { deny: w.hookEnv.deny } : { value: { ...w.hookEnv, CLAUDE_PLUGIN_ROOT: w.root } }))
  on('env.get', ($: any, e: any) => ({ value: w.env[e.name] }))
  // The ui.log lines, the switches and the calls the other mods make at the start (./plugin-setup-world.ts).
  answerSetupHost(on, w, FRAME)
  on('fs.stat', ($: any, e: any) => {
    const path = pathOf(w, e)
    const refused = w.refuse(w, path)
    if (refused !== undefined) return { deny: refused }
    const text = textOf(w, path)
    if (text !== undefined) return { value: { kind: 'file', size: new TextEncoder().encode(text).length, mtimeMs: NOW - 60_000, isLink: false } }
    const mtimeMs = w.dirs.get(path)
    if (mtimeMs !== undefined) return { value: { kind: 'dir', size: 0, mtimeMs, isLink: false } }
    return missing(path)
  })
  on('fs.read', ($: any, e: any) => {
    const path = pathOf(w, e)
    if (w.root === '' && /[\\/]setup\.config\.json$/.test(path)) w.root = path.slice(0, -'/setup.config.json'.length)
    const text = textOf(w, path)
    if (text === undefined) return missing(path)
    return e.as === 'bytes' ? { value: { base64: btoa(text) } } : { value: text }
  })
  on('fs.write', ($: any, e: any) => {
    const path = pathOf(w, e)
    const text = String(e.text)
    w.writes.push({ path, text })
    const rel = relOf(w, path)
    if (rel !== null) w.rootFiles.set(rel, text)
    else w.files.set(path, text)
    return { value: undefined }
  })
  on('fs.list', ($: any, e: any) => {
    const path = pathOf(w, e)
    const names = w.lists.get(path)
    return names === undefined ? missing(path) : { value: names.map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false })) }
  })
  on('process.run', ($: any, e: any) => {
    const raw = [...e.argv].map(String)
    const [head = '', flag, script = '', dir = ''] = raw
    // A lock script or the step runner is recorded by its tag (TAKE, FREE, RUN), so the expected argv stay readable.
    const argv = flag === '-e' ? [head, flag, tagOf(script), ...raw.slice(3)] : raw
    w.runs.push({ argv, cwd: e.init?.cwd, env: e.init?.env, timeoutMs: e.init?.timeoutMs })
    const tag = argv[2]
    if (flag === '-p' && script === PROBE) {
      const answer = w.nodes.get(head)
      return answer === undefined ? { deny: `$.process.run(${head}) failed to start: ENOENT` } : ran(0, `${answer}\n`)
    }
    // What DEPS_LOCK_TAKE does to this world: makes the lock and answers the token, answers no token while the lock is
    // held and not stale, or breaks a stale one with the note the script writes (w.stale is its reason) and takes it.
    if (tag === 'TAKE') {
      w.takes += 1
      if (w.takes === w.holderDoneAt) {
        w.dirs.delete(dir)
        w.files.set(w.abi, '147\n')
      }
      if (w.takeFails !== null) return ran(1, '', w.takeFails)
      const notes: string[] = []
      if (w.dirs.has(dir) && w.stale !== null) {
        notes.push(`broke a stale ${dir} (${w.stale})`)
        w.dirs.delete(dir)
      }
      if (w.dirs.has(dir)) return ran(0, JSON.stringify({ token: null, notes }))
      w.dirs.set(dir, w.clock.now())
      return ran(0, JSON.stringify({ token: TOKEN, notes }))
    }
    // The step runner: the step itself (argv from the sixth on), or exit 4 and its text when the lock is another's.
    if (tag === 'RUN') {
      if (w.lost) return ran(4, '', `the install lock ${dir} no longer holds the token of this session`)
      const a = w.answer(w, raw.slice(5))
      return 'deny' in a ? { deny: a.deny } : ran(a.exitCode, a.stdout ?? '', a.stderr ?? '')
    }
    if (tag === 'FREE') {
      if (w.freeFails !== null) return ran(1, '', w.freeFails)
      if (w.lost) return ran(0, JSON.stringify({ notes: [`${dir} holds no record of this session at release; left in place`] }))
      return ran(0, JSON.stringify({ notes: w.dirs.delete(dir) ? [] : [`${dir} was already gone at release`] }))
    }
    const a = w.answer(w, raw)
    return 'deny' in a ? { deny: a.deny } : ran(a.exitCode, a.stdout ?? '', a.stderr ?? '')
  })
  return w
}

const argvs = (w: World): string[][] => w.runs.map((r) => r.argv)
const quick = (argv: string[]): Run => ({ argv, cwd: undefined, env: undefined, timeoutMs: SHORT })

test('every bundle present and the extra dependencies current: the Node probe is the only command, nothing is written, and no line reaches the person', SLOW, async ($, on) => {
  const w = world(on)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(w.said.filter((line) => line.to !== 'debug')).toEqual([])
  expect(w.runs).toEqual([quick([NODE, '-p', PROBE])])
  expect(w.writes).toEqual([])
})

test('one run as hooks/index.ts logs it: bundles, shims, rules, path, deps in that order; the outcomes, the detail and the end to the debug log alone; the report lines to the transcript', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  w.rootFiles.set('bin/lib/specgrep.mjs', '')
  await fire($, w)
  expect(w.said).toEqual([
    { text: 'plugin-setup: bundles: missing', to: 'debug' },
    {
      text:
        '3-pillars-tasks-management setup: bin/lib/specgrep.mjs is empty and bin/lib/trddgrep.mjs is missing, so the tools that need them cannot run. ' +
        'To get them back, uninstall the plugin with `claude plugin uninstall 3-pillars-tasks-management --scope <scope> --keep-data` (--keep-data keeps its data folder), ' +
        'then install it again with `claude plugin install 3-pillars-tasks-management --scope <scope>`, where <scope> is the scope it is installed in: user, project or local ' +
        '(`claude plugin list` shows it). An update brings nothing back at the same version. ' +
        'Somebody who changed the source rebuilds them with /3-pillars-tasks-management:rebuild-binaries.',
      to: 'transcript',
    },
    { text: 'plugin-setup: shims: off', to: 'debug' },
    { text: 'plugin-setup: rules: off', to: 'debug' },
    { text: 'plugin-setup: path: off', to: 'debug' },
    { text: 'plugin-setup: deps: none', to: 'debug' },
    { text: 'plugin-setup: detail: the extra dependencies are up to date', to: 'debug' },
    { text: 'plugin-setup: done', to: 'debug' },
  ])
  expect(w.runs).toEqual([quick([NODE, '-p', PROBE])])
})

// WHY written out raw (TRDD-MHNCNW1W): seen() masks the expected lines with the debug log's own mask, so a mask that hid
// too much or too little would pass every row of this file. This row writes what the debug log and the transcript get,
// character for character: the home folder (/home/u in this world) as ~, and the home of another user, /home/u2, with
// its name replaced by <user> and not read as this home, although its name begins with u.
test('a line that names the home folder shows it as ~, and the home of another user with its name replaced, written out without seen()', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.answer = (w, argv) => (argv[1] === 'ci' ? { exitCode: 1, stderr: 'npm ERR! log in /home/u/.npm/_logs/debug-0.log; config /home/u2/.npmrc' } : defaultAnswer(w, argv))
  await fire($, w)
  expect(w.said).toEqual([
    { text: 'plugin-setup: bundles: none', to: 'debug' },
    { text: 'plugin-setup: detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs', to: 'debug' },
    { text: 'plugin-setup: shims: off', to: 'debug' },
    { text: 'plugin-setup: rules: off', to: 'debug' },
    { text: 'plugin-setup: path: off', to: 'debug' },
    { text: 'plugin-setup: deps: failed', to: 'debug' },
    { text: '3-pillars-tasks-management setup: `npm ci --omit=dev --silent` exited 1; better-sqlite3 not installed, and the next session tries again', to: 'transcript' },
    { text: 'plugin-setup: detail: npm ERR! log in ~/.npm/_logs/debug-0.log; config /home/<user>/.npmrc', to: 'debug' },
    { text: 'plugin-setup: done', to: 'debug' },
  ])
})

test('a session start while the run of an earlier start still goes starts no second run and says so in the debug log; the next start after it runs again', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.dirs.set(LOCK, NOW - 5_000)
  // The first run waits for the install lock another session holds: settle() returns while it sleeps on the clock.
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await w.clock.settle()
  await fire($, w)
  const skipped = 'plugin-setup: a setup run started by an earlier session start of this process is still going; this start runs none'
  expect(w.said.filter((line) => line.text === skipped)).toEqual([{ text: skipped, to: 'debug' }])
  expect(w.said.filter((line) => line.text === 'plugin-setup: done').length).toBe(1)
  expect(argvs(w).filter((a) => a[2] === PROBE).length).toBe(1)
  expect(argvs(w).filter((a) => a[2] === 'TAKE').length).toBe(61)
  // The run ended, so the next start runs: the lock is still held, so it waits and gives up again.
  await fire($, w)
  expect(argvs(w).filter((a) => a[2] === PROBE).length).toBe(2)
  expect(w.said.filter((line) => line.text === skipped).length).toBe(1)
})

// WHY these two rows (TRDD-P0F9IGRW 5d, option 1): a session that is not interactive ends with its turn and cuts a setup
// left on a timer, so its start awaits the setup; an interactive one gets it on a timer, so its prompt never waits.
test('a session that is not interactive (claude -p, the SDK) runs the setup inside its start: the setup is done when the start returns', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  await $.session.start({ surface: 'terminal', isInteractive: false, cwd: '/work' })
  // No settle and no move of the clock: the start itself awaited the whole run.
  expect(w.said.map((line) => line.text)).toEqual([
    'plugin-setup: bundles: missing',
    TRDD_LINE,
    'plugin-setup: shims: off',
    'plugin-setup: rules: off',
    'plugin-setup: path: off',
    'plugin-setup: deps: none',
    'plugin-setup: detail: the extra dependencies are up to date',
    'plugin-setup: done',
  ])
  expect(argvs(w)).toEqual([[NODE, '-p', PROBE]])
})

test('an interactive session gets the setup on a timer: its start returns before any of the setup ran', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  expect(w.said).toEqual([])
  expect(w.runs).toEqual([])
  await untilDone(w, 0)
  expect(w.said.at(-1)).toEqual({ text: 'plugin-setup: done', to: 'debug' })
  expect(argvs(w)).toEqual([[NODE, '-p', PROBE]])
})

// WHY (TRDD-0IKZJBOO): users never compile (USER, 2026-12-03), and the build script this function ran could download a
// build library at a session start. deps is switched off here, since its Node probe is a process too: each start below
// then runs the bundles function alone, and not one process may start in any of them.
test('the bundles function starts no process in any case: missing, empty, a folder, refused, all there, no hook env, another system', SLOW, async ($, on) => {
  const w = world(on)
  w.off.add('plugin-setup.deps')
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  await fire($, w)
  w.rootFiles.set('bin/lib/trddgrep.mjs', '')
  await fire($, w)
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  w.dirs.set(`${w.root}/bin/lib/trddgrep.mjs`, NOW)
  await fire($, w)
  w.dirs.clear()
  w.refuse = (w, path) => (relOf(w, path) === 'bin/lib/trddgrep.mjs' ? 'EACCES: permission denied' : undefined)
  await fire($, w)
  w.refuse = () => undefined
  w.rootFiles.set('bin/lib/trddgrep.mjs', 'bundle')
  await fire($, w)
  w.hookEnv = { deny: 'cannot make the data dir' }
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  await fire($, w)
  w.machine = { sysname: 'FreeBSD', machine: 'amd64' }
  await fire($, w)
  // The processes first: on the code that ran build_tools.py this is the assertion that fails.
  expect(w.runs).toEqual([])
  expect(w.writes).toEqual([])
  expect(w.said.filter((line) => line.text.startsWith('plugin-setup: bundles: ')).map((line) => line.text)).toEqual([
    'plugin-setup: bundles: missing',
    'plugin-setup: bundles: missing',
    'plugin-setup: bundles: missing',
    'plugin-setup: bundles: failed',
    'plugin-setup: bundles: none',
    'plugin-setup: bundles: missing',
    'plugin-setup: bundles: unsupported',
  ])
})

test('a missing bundle is named with the way to get it back, and nothing is run for it', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  await fire($, w)
  expect(w.root).toMatch(/^\/./)
  expect(w.logs).toEqual(seen(w, ['bundles: missing', TRDD_LINE, 'deps: none', 'detail: the extra dependencies are up to date']))
  expect(w.said.filter((line) => line.to !== 'debug')).toEqual([{ text: TRDD_LINE, to: 'transcript' }])
  expect(w.runs).toEqual([quick([NODE, '-p', PROBE])])
})

test('an empty bundle is named as empty', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.set('bin/lib/specgrep.mjs', '')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: missing',
    `${PLUGIN} setup: bin/lib/specgrep.mjs is empty, so the tools that need it cannot run. To get it back, ${WAY_BACK}${REBUILD}`,
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(argvs(w)).toEqual([[NODE, '-p', PROBE]])
})

test('a bundle the host refuses to look at stops the check with a line: nothing is run', SLOW, async ($, on) => {
  const w = world(on)
  w.refuse = (w, path) => (relOf(w, path) === 'bin/lib/card-graph.mjs' ? 'EACCES: permission denied' : undefined)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: failed',
    `${PLUGIN} setup: bin/lib/card-graph.mjs could not be checked (${PLUGIN}: $.fs.stat: EACCES: permission denied), so the check of the bundles stopped there`,
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(argvs(w)).toEqual([[NODE, '-p', PROBE]])
})

test('a platform the config declares no bundle for is said, and nothing is looked at for it', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.set('setup.config.json', JSON.stringify({ ...CONFIG, bundles: { 'win32-x64': BUNDLES } }))
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: unsupported',
    `${PLUGIN} setup: the setup config declares no bundle for darwin-arm64, so none was checked`,
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(argvs(w)).toEqual([[NODE, '-p', PROBE]])
})

test('when the hook env cannot be made the bundles are still checked, and deps says DATA is not known', SLOW, async ($, on) => {
  const w = world(on)
  w.hookEnv = { deny: 'cannot make the data dir' }
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: missing',
    TRDD_LINE,
    'deps: skip',
    `${PLUGIN} setup: the plugin data dir is not known, so the extra dependencies were not installed`,
  ]))
  expect(w.runs).toEqual([])
})

test('a Node ABI change installs with the picked Node first on PATH, stamps, and frees the lock', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: installed',
    `detail: installed with ${NODE} (Node ABI 147): Node ABI 127 -> 147`,
  ]))
  const env = { ...HOOK_ENV, CLAUDE_PLUGIN_ROOT: w.root, PATH: `/opt/homebrew/bin:${PATH}` }
  expect(w.runs).toEqual([
    quick([NODE, '-p', PROBE]),
    quick(TAKEN),
    { argv: step(NPM, 'ci', '--omit=dev', '--silent'), cwd: DATA, env, timeoutMs: LONG },
    { argv: step(NPM, 'run', 'install', '--silent'), cwd: `${DATA}/node_modules/better-sqlite3`, env, timeoutMs: LONG },
    quick(FREED),
  ])
  expect(w.writes).toEqual([
    { path: `${DATA}/package.json`, text: PKG },
    { path: `${DATA}/package-lock.json`, text: LOCKFILE },
    { path: ABI, text: '147\n' },
    { path: SRC, text: `${STAMP}\n` },
  ])
  expect(w.dirs.has(LOCK)).toBe(false)
})

test('a manifest change installs', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(SRC, '1 1\n')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: installed',
    `detail: installed with ${NODE} (Node ABI 147): the manifests changed`,
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    TAKEN,
    step(NPM, 'ci', '--omit=dev', '--silent'),
    step(NPM, 'run', 'install', '--silent'),
    FREED,
  ])
  expect(w.writes.slice(2)).toEqual([
    { path: ABI, text: '147\n' },
    { path: SRC, text: `${STAMP}\n` },
  ])
})

test('the stamped Node is picked over the one first on PATH, so the PATH change reinstalls nothing', SLOW, async ($, on) => {
  const w = world(on)
  w.nodes.set(NODE22, '22 127')
  w.files.set(ABI, '127\n')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    [NODE22, '-p', PROBE],
  ])
  expect(w.writes).toEqual([])
})

test('a failed npm step stamps nothing and still frees the lock', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.answer = (w, argv) => (argv[1] === 'ci' ? { exitCode: 1, stderr: 'npm ERR! network' } : defaultAnswer(w, argv))
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: failed',
    `${PLUGIN} setup: \`npm ci --omit=dev --silent\` exited 1; better-sqlite3 not installed, and the next session tries again`,
    'detail: npm ERR! network',
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    TAKEN,
    step(NPM, 'ci', '--omit=dev', '--silent'),
    FREED,
  ])
  expect(w.writes.map((x) => x.path)).toEqual([`${DATA}/package.json`, `${DATA}/package-lock.json`])
  expect(w.dirs.has(LOCK)).toBe(false)
})

// WHY the row names the interactive session (TRDD-NE28T28O): fire() starts one, whose setup runs from a timer after the
// start returns, and there a live 60 s wait ran to its end (run I1). A session that is not interactive waits inside its
// start hook, whose 10 s budget counts the sleeps between the polls: the row after this one checks its cap.
test('an interactive session waits 60 s for a lock another session holds, then gives up and leaves it', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.dirs.set(LOCK, NOW - 5_000)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: busy',
    `${PLUGIN} setup: another install holds ${LOCK} for over 60 s; the extra dependencies were not installed this session`,
  ]))
  expect(argvs(w).filter((a) => a[2] === 'TAKE').length).toBe(61)
  expect(argvs(w).some((a) => a[2] === 'RUN' || a[2] === 'FREE')).toBe(false)
  expect(w.dirs.get(LOCK)).toBe(NOW - 5_000)
})

// WHY (TRDD-NE28T28O): with the whole 60 s wait inside the start hook, Claude Code skipped the hook at about 12 s and no
// line was said (run P0). The kit lets a held mock-clock wait go only after ten seconds of real time (mock.clock of
// claude-code/testing), so the budget is never met here: the row checks the cap itself, five polls of 1 s and six takes,
// and the line that names the shorter wait.
test('a session that is not interactive waits 5 s at most for a lock another session holds, inside its start, then gives up and leaves it', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.dirs.set(LOCK, NOW - 5_000)
  // Not awaited at once: the start awaits the setup, which sleeps on the mock clock until untilDone moves it.
  const started = $.session.start({ surface: 'terminal', isInteractive: false, cwd: '/work' })
  await untilDone(w, 0)
  await started
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: busy',
    `${PLUGIN} setup: another install holds ${LOCK} for over 5 s, the longest a session that is not interactive waits for it; the extra dependencies were not installed this session`,
  ]))
  expect(argvs(w).filter((a) => a[2] === 'TAKE').length).toBe(6)
  expect(argvs(w).some((a) => a[2] === 'RUN' || a[2] === 'FREE')).toBe(false)
  expect(w.dirs.get(LOCK)).toBe(NOW - 5_000)
})

// WHY the take script answers these rows itself: whether a held lock is stale is decided inside DEPS_LOCK_TAKE, which
// notes the break; tests/plugin-setup-scripts.test.mjs runs it on real folders. Here the stub notes what it would, so
// these rows check what runDeps does with the answer: one take, the note in the detail, and the install going on.
test('a lock older than 10 minutes with no owner record is broken by the take, the note goes to the detail, and the install goes on', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.dirs.set(LOCK, NOW - 11 * 60_000)
  w.stale = 'no owner record of this folder, 660 s old'
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: installed',
    `detail: installed with ${NODE} (Node ABI 147): Node ABI 127 -> 147`,
    `detail: lock: broke a stale ${LOCK} (no owner record of this folder, 660 s old)`,
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    TAKEN,
    step(NPM, 'ci', '--omit=dev', '--silent'),
    step(NPM, 'run', 'install', '--silent'),
    FREED,
  ])
})

test('a lock whose session and step runner no longer run is broken by the first take, with no wait, and the install goes on', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.dirs.set(LOCK, NOW - 5_000)
  w.stale = 'pid 777 and its step are not running'
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: installed',
    `detail: installed with ${NODE} (Node ABI 147): Node ABI 127 -> 147`,
    `detail: lock: broke a stale ${LOCK} (pid 777 and its step are not running)`,
  ]))
  expect(argvs(w).filter((a) => a[2] === 'TAKE').length).toBe(1)
  expect(w.dirs.has(LOCK)).toBe(false)
})

test('a step runner that finds the lock taken by another session stops deps with a line, stamps nothing, and leaves the lock to it', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.lost = true
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: failed',
    `${PLUGIN} setup: the install lock ${LOCK} no longer held the token of this session, so the extra dependencies were left to the session that holds it`,
    `detail: lock: ${LOCK} holds no record of this session at release; left in place`,
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    TAKEN,
    step(NPM, 'ci', '--omit=dev', '--silent'),
    FREED,
  ])
  expect(w.writes.map((x) => x.path)).toEqual([`${DATA}/package.json`, `${DATA}/package-lock.json`])
  expect(w.dirs.has(LOCK)).toBe(true)
})

test('a lock that cannot be freed after an install adds a line naming it to the report', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.freeFails = `EACCES: permission denied, rmdir '${LOCK}'`
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: installed',
    `${PLUGIN} setup: the install lock ${LOCK} could not be removed (EACCES: permission denied, rmdir '${LOCK}'); a session 10 minutes after it was taken breaks it`,
    `detail: installed with ${NODE} (Node ABI 147): Node ABI 127 -> 147`,
  ]))
  expect(w.dirs.has(LOCK)).toBe(true)
})

test('when the session it waited for finished the install, nothing is installed again', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.dirs.set(LOCK, NOW - 5_000)
  w.holderDoneAt = 3
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: none',
    'detail: another session installed them while this one waited: the extra dependencies are up to date',
  ]))
  expect(argvs(w).filter((a) => a[2] === 'TAKE').length).toBe(3)
  expect(argvs(w).some((a) => a[2] === 'RUN')).toBe(false)
  expect(w.writes).toEqual([])
  expect(w.dirs.has(LOCK)).toBe(false)
})

test('with no Node 22-26 nothing is installed', SLOW, async ($, on) => {
  const w = world(on)
  w.nodes.set(NODE, '20 115')
  w.files.set(ABI, '127\n')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: skip',
    `${PLUGIN} setup: no Node 22-26 was found, so the extra dependencies were not installed`,
  ]))
  expect(argvs(w)).toEqual([[NODE, '-p', PROBE]])
})

test('with no npm beside the Node or on PATH nothing is installed', SLOW, async ($, on) => {
  const w = world(on)
  w.files.delete(NPM)
  w.files.set(ABI, '127\n')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: skip',
    `${PLUGIN} setup: npm was not found, so the extra dependencies were not installed (Node ABI 127 -> 147)`,
  ]))
  expect(argvs(w)).toEqual([[NODE, '-p', PROBE]])
})

test('a package.json that lists an undeclared package is refused before any Node is probed', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.set('package.json', '{"name":"fixture","dependencies":{"better-sqlite3":"12.11.1","left-pad":"1.3.0"}}\n')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: refused',
    `${PLUGIN} setup: package.json lists left-pad, which the setup config does not declare; nothing was installed`,
  ]))
  expect(w.runs).toEqual([])
})

test('a check file the host refuses to look at stops deps with a line before any Node is probed', SLOW, async ($, on) => {
  const w = world(on)
  w.refuse = (w, path) => (path === NATIVE ? 'EACCES: permission denied' : undefined)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: failed',
    `${PLUGIN} setup: ${NATIVE} could not be checked (${PLUGIN}: $.fs.stat: EACCES: permission denied), so nothing was installed`,
  ]))
  expect(w.runs).toEqual([])
  expect(w.writes).toEqual([])
})

test('a lock the take script cannot look at stops deps with the reason, and the lock is left', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.dirs.set(LOCK, NOW - 1000)
  w.takeFails = `EACCES: permission denied, stat '${LOCK}'`
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: failed',
    `${PLUGIN} setup: the install lock ${LOCK} could not be taken (EACCES: permission denied, stat '${LOCK}'); the extra dependencies were not installed this session`,
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    TAKEN,
  ])
  expect(w.dirs.has(LOCK)).toBe(true)
})

test('a check file refused after the lock is taken stops deps with a line, and the lock is freed', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.refuse = (w, path) => (path === NATIVE && w.takes > 0 ? 'EACCES: permission denied' : undefined)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: failed',
    `${PLUGIN} setup: ${NATIVE} could not be checked (${PLUGIN}: $.fs.stat: EACCES: permission denied), so nothing was installed`,
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    TAKEN,
    FREED,
  ])
  expect(w.writes).toEqual([])
  expect(w.dirs.has(LOCK)).toBe(false)
})

test('a check file refused after the install stops deps with a line, nothing is stamped, and the lock is freed', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.refuse = (w, path) => (path === NATIVE && w.runs.some((r) => r.argv.includes('ci')) ? 'EACCES: permission denied' : undefined)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: failed',
    `${PLUGIN} setup: ${NATIVE} could not be checked (${PLUGIN}: $.fs.stat: EACCES: permission denied), so nothing was installed`,
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    TAKEN,
    step(NPM, 'ci', '--omit=dev', '--silent'),
    step(NPM, 'run', 'install', '--silent'),
    FREED,
  ])
  expect(w.writes.map((x) => x.path)).toEqual([`${DATA}/package.json`, `${DATA}/package-lock.json`])
  expect(w.dirs.has(LOCK)).toBe(false)
})

test('a failed step and a check file refused after it: both lines are said, the step line first, and nothing is stamped', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(ABI, '127\n')
  w.answer = (w, argv) => (argv[1] === 'ci' ? { exitCode: 1, stderr: 'npm ERR! network' } : defaultAnswer(w, argv))
  w.refuse = (w, path) => (path === NATIVE && w.runs.some((r) => r.argv.includes('ci')) ? 'EACCES: permission denied' : undefined)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: failed',
    `${PLUGIN} setup: \`npm ci --omit=dev --silent\` exited 1; better-sqlite3 not installed, and the next session tries again`,
    `${PLUGIN} setup: ${NATIVE} could not be checked (${PLUGIN}: $.fs.stat: EACCES: permission denied), so nothing was installed`,
    'detail: npm ERR! network',
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    TAKEN,
    step(NPM, 'ci', '--omit=dev', '--silent'),
    FREED,
  ])
  expect(w.writes.map((x) => x.path)).toEqual([`${DATA}/package.json`, `${DATA}/package-lock.json`])
  expect(w.dirs.has(LOCK)).toBe(false)
})

test('a relative PATH entry is searched from the session folder, as command -v searched it, and its Node probed by its absolute path', SLOW, async ($, on) => {
  const w = world(on)
  w.env.PATH = `bin:${PATH}`
  w.nodes.set('/work/bin/node', '26 147')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(argvs(w)).toEqual([['/work/bin/node', '-p', PROBE]])
})

test('a Node found through a relative PATH entry runs by its absolute path, and npm by the path found, so the steps build for that Node', SLOW, async ($, on) => {
  const w = world(on)
  w.env.PATH = `bin:${PATH}`
  w.nodes.set('/work/bin/node', '26 147')
  w.files.delete(ABI)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: installed',
    'detail: installed with /work/bin/node (Node ABI 147): no Node ABI stamp (now 147)',
  ]))
  // TRDD-P0F9IGRW Plan v2 item 14, proposal 5: the entry bin is made absolute from $.session.cwd() (/work here), so the
  // probe, the lock, npm and the Node first on the PATH of the steps name the same files from any cwd. The rest of PATH
  // is passed on as the user has it.
  const env = { ...HOOK_ENV, CLAUDE_PLUGIN_ROOT: w.root, PATH: `/work/bin:bin:${PATH}` }
  expect(w.runs).toEqual([
    quick(['/work/bin/node', '-p', PROBE]),
    quick(['/work/bin/node', '-e', 'TAKE', LOCK, PID, '600000']),
    { argv: ['/work/bin/node', '-e', 'RUN', LOCK, TOKEN, NPM, 'ci', '--omit=dev', '--silent'], cwd: DATA, env, timeoutMs: LONG },
    { argv: ['/work/bin/node', '-e', 'RUN', LOCK, TOKEN, NPM, 'run', 'install', '--silent'], cwd: `${DATA}/node_modules/better-sqlite3`, env, timeoutMs: LONG },
    quick(['/work/bin/node', '-e', 'FREE', LOCK, TOKEN]),
  ])
})

test('an empty PATH entry (a::b) is the session folder, as command -v reads it, and the Node there is probed by its absolute path', SLOW, async ($, on) => {
  const w = world(on)
  w.env.PATH = 'a::b'
  w.nodes.set('/work/node', '26 147')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(argvs(w)).toEqual([['/work/node', '-p', PROBE]])
})

test('THREEP_NODE_CANDIDATES replaces the fixed Node candidates, as find-node.sh reads it', SLOW, async ($, on) => {
  const w = world(on)
  w.env.THREEP_NODE_CANDIDATES = '/x/node'
  w.nodes.set('/x/node', '22 127')
  w.nodes.set(NODE22, '22 127')
  w.files.set(ABI, '127\n')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    ['/x/node', '-p', PROBE],
  ])
})

test('a relative THREEP_NODE_CANDIDATES entry is made absolute from the session folder before it is probed', SLOW, async ($, on) => {
  const w = world(on)
  w.env.THREEP_NODE_CANDIDATES = 'x/node'
  w.nodes.set('/work/x/node', '22 127')
  w.files.set(ABI, '127\n')
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'bundles: none',
    'detail: every bundle is present: bin/lib/card-graph.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs, bin/lib/trddgrep.mjs',
    'deps: none',
    'detail: the extra dependencies are up to date',
  ]))
  expect(argvs(w)).toEqual([
    [NODE, '-p', PROBE],
    ['/work/x/node', '-p', PROBE],
  ])
})
test('a setup config that is not valid stops both functions', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.set('setup.config.json', JSON.stringify({ ...CONFIG, schema: 1 }))
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [`plugin-setup: ${w.root}/setup.config.json is not a valid setup config: the config schema must be 2, so nothing was checked or installed`]))
  expect(w.runs).toEqual([])
})

test('a session folder that cannot be read stops both functions', SLOW, async ($, on) => {
  const w = world(on)
  w.cwd = { deny: 'no session folder' }
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [`plugin-setup: the session folder could not be read (${PLUGIN}: $.session.cwd: no session folder), so nothing was checked or installed`]))
  expect(w.runs).toEqual([])
})

const WIN_NODE = 'C:\\Program Files\\nodejs\\node.exe'
const WIN_NPM_CLI = 'C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js'
const WIN_DATA = 'C:\\Users\\username\\.claude\\plugins\\data\\3-pillars-tasks-management-inline'
const WIN_PATH = 'C:\\Program Files\\nodejs;C:\\Windows\\system32'

/** A Windows machine with Node 22 from the Node installer and nothing installed yet. */
function winWorld(on: any): World {
  const w = world(on)
  w.os = 'win32'
  w.cwd = 'C:\\work'
  w.machine = { sysname: 'Windows_NT', machine: 'AMD64' }
  w.env = { PATH: WIN_PATH, USERPROFILE: 'C:\\Users\\username', ProgramFiles: 'C:\\Program Files' }
  w.hookEnv = { ...HOOK_ENV, CLAUDE_PLUGIN_DATA: WIN_DATA }
  w.nodes = new Map([[WIN_NODE, '22 127']])
  w.files = new Map([[WIN_NPM_CLI, 'npm']])
  w.native = `${WIN_DATA}\\node_modules\\better-sqlite3\\build\\Release\\better_sqlite3.node`
  w.abi = `${WIN_DATA}\\.node-abi`
  w.rootFiles.delete('bin/lib/trddgrep.mjs')
  return w
}

test('on win32 a missing bundle starts no process, and npm runs as node.exe npm-cli.js, never a .cmd', SLOW, async ($, on) => {
  const w = winWorld(on)
  await fire($, w)
  const lock = `${WIN_DATA}\\.install.lock`
  const env = { ...HOOK_ENV, CLAUDE_PLUGIN_DATA: WIN_DATA, CLAUDE_PLUGIN_ROOT: w.root, PATH: `C:\\Program Files\\nodejs;${WIN_PATH}` }
  expect(w.logs).toEqual(seen(w, [
    'bundles: missing',
    TRDD_LINE,
    'deps: installed',
    `detail: installed with ${WIN_NODE} (Node ABI 127): better-sqlite3 is not installed; no Node ABI stamp (now 127); no manifest stamp`,
  ]))
  expect(argvs(w)).toEqual([
    [WIN_NODE, '-p', PROBE],
    [WIN_NODE, '-e', 'TAKE', lock, PID, '600000'],
    [WIN_NODE, '-e', 'RUN', lock, TOKEN, WIN_NODE, WIN_NPM_CLI, 'ci', '--omit=dev', '--silent'],
    [WIN_NODE, '-e', 'RUN', lock, TOKEN, WIN_NODE, WIN_NPM_CLI, 'run', 'install', '--silent'],
    [WIN_NODE, '-e', 'FREE', lock, TOKEN],
  ])
  expect(w.runs[2]).toEqual({ argv: [WIN_NODE, '-e', 'RUN', lock, TOKEN, WIN_NODE, WIN_NPM_CLI, 'ci', '--omit=dev', '--silent'], cwd: WIN_DATA, env, timeoutMs: LONG })
  expect(w.runs[3]?.cwd).toBe(`${WIN_DATA}\\node_modules\\better-sqlite3`)
  expect(w.runs.some((r) => r.argv.some((a) => a.toLowerCase().endsWith('.cmd')))).toBe(false)
  expect(w.writes.map((x) => x.path)).toEqual([`${WIN_DATA}\\package.json`, `${WIN_DATA}\\package-lock.json`, `${WIN_DATA}\\.node-abi`, `${WIN_DATA}\\.src-version`])
})
