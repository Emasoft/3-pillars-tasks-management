// Wiring tests of the shims and rules I/O (hooks/plugin-setup/rules-io.ts, TRDD-P0F9IGRW increments 5c and 5d). Each test
// starts a session through hooks/index.ts, which runs the setup on a timer (hooks/plugin-setup/start.ts), lets the setup
// run to its end (./plugin-setup-world.ts fire), and reads what the setup asked of the host: every $.process.run (which
// script, its arguments, its stdin, its timeout) and its ui.log lines. The bundles and deps are switched off here;
// plugin-setup-io.test.ts tests them. Each logs assertion writes the lines as the setup reports them ("shims: updated",
// the report's lines, "detail: ..."), and seen() turns them into what index.ts logs.
//
// No script runs here: the kit answers each $.process.run, and the stub does to this file's maps what the script would do
// (tests/plugin-setup-scripts.test.mjs runs the scripts themselves). A script is told by a phrase of its own text. Every
// expected argument and line is written out, so a changed command or text turns these red.
// cspell:ignore sysname argvs prrdgrep oldtool
import { expect, mock, test } from 'claude-code/testing'

import { answerSetupHost, fire, seen, type SetupHost } from './plugin-setup-world'
import { SLOW } from './slow'

const PLUGIN = '3-pillars-tasks-management'
const HOME = '/home/u'
const DATA = `${HOME}/.claude/plugins/data/${PLUGIN}-inline`
const LOCK = `${DATA}/.rules-install.lock`
const NOTICES = `${DATA}/.rules-install-notices.json`
const BIN = `${DATA}/bin`
const REF = `${DATA}/rules-reference/kanban-full.md`
const RULE = `${HOME}/.claude/rules/kanban.md`
const NODE = '/opt/homebrew/bin/node'
const PATH = '/usr/local/bin:/opt/homebrew/bin:/usr/bin'
const SHORT = 15_000
const TOKEN = 'a'.repeat(32)
const REF_BODY = 'Kanban reference. Data dir: ~/.claude/plugins/data/3-pillars-tasks-management-inline/rules-reference/\n'
const RULE_BODY = `Kanban rule. See ~/.claude/plugins/data/3-pillars-tasks-management-inline/rules-reference/kanban-full.md and run ${BIN}/trddgrep.\n`
// The sha256 of each body and copy, as `node -e` printed them (2026-11-28).
const REF_COPY = `<!-- ${PLUGIN}:installed-rule version=0.1.0 sha256=506e522b05fe749a350e8b0b4f8f38cd8ebb6354b32d242f4a6dd8c07be0ed02 -->\n${REF_BODY}`
const RULE_COPY = `<!-- ${PLUGIN}:installed-rule version=0.1.0 sha256=0312f9e05c2ed75930bde3f155bcfd3b4baa1e341af1a304d953e3cdff3bf7d0 -->\n${RULE_BODY}`
const EDITED = `<!-- ${PLUGIN}:installed-rule version=0.1.0 sha256=0312f9e05c2ed75930bde3f155bcfd3b4baa1e341af1a304d953e3cdff3bf7d0 -->\nKanban rule, edited by hand.\n`
const EDITED_SHA = '1d3e3d31a5bc965e85a40b1393b774edab33d91a3bdf7f4d3a08f80c5e1ac7dc'
const OTHER_BODY = 'Kanban rule. See ~/.claude/plugins/data/3-pillars-tasks-management-dev/rules-reference/kanban-full.md.\n'
const OTHER = `<!-- ${PLUGIN}:installed-rule version=0.1.0 sha256=2e58481da5b255d3cfa437dbbb895e53b57f13609bee1678f19307b9e34d7851 -->\n${OTHER_BODY}`
const OTHER_SHA = 'ff63f47a1354d6560293b4c5c16cb971b1dbd0fb3057336d47c41b2473142a89'
const OTHER_DATA = `${HOME}/.claude/plugins/data/${PLUGIN}-dev`
const MINE_SHA = 'fcbc800db3f1867000b852f1ce0044b8f1584f76ade1ed6e65189824f95c3cda'
const OLD_SHIM = `#!/usr/bin/env bash\n# ${PLUGIN}:data-bin-shim version=0.0.9\n# baked-root="/old/cache/0.0.9"\nexec true\n`
const OLD_SHIM_SHA = 'e53044e8d6c524642e01b72a33134632ae4941ed8417939f053666d11184e563'
const CONFIG = {
  schema: 2,
  plugin: PLUGIN,
  bundles: { '*': ['bin/lib/trddgrep.mjs'] },
  rebuildSkill: 'rebuild-binaries',
  deps: null,
  rules: {
    groups: [
      { from: 'rules/references', base: 'data', to: 'rules-reference', shared: false },
      { from: 'rules', base: 'config', to: 'rules', shared: true },
    ],
    tokens: { '3P_DATA_DIR': 'dataDir', '3P_BIN_DIR': 'binDir' },
  },
  shims: { from: 'bin', dir: 'bin' },
}

type Run = { kind: string; args: string[]; stdin: string | undefined; timeoutMs: number | undefined }
// The frame of every run here (./plugin-setup-world.ts answerSetupHost): the bundles, path and deps switched off, and the end.
const FRAME = ['plugin-setup: bundles: off', 'plugin-setup: path: off', 'plugin-setup: deps: off', 'plugin-setup: done']
type World = SetupHost & {
  /** The plugin root, learned from the setup's first read of setup.config.json ($.plugin.root, the stage folder). */
  root: string
  /** Files under the root by their path relative to it, and the mode the stub reports for each. */
  rootFiles: Map<string, string>
  rootModes: Map<string, number>
  /** Every other file by its absolute path, and its mode. */
  files: Map<string, string>
  modes: Map<string, number>
  /** Folders outside the maps that exist (a baked root, another DATA dir). */
  existing: Set<string>
  env: Record<string, string>
  hookEnv: Record<string, string> | { deny: string }
  nodes: Map<string, string>
  /** The token the lock holds now; null when it is free. */
  holder: string | null
  /** At this change (1 for the first) another session takes the lock: that change and every later one answer LOCK_LOST. */
  loseAt: number
  changes: number
  /** A change to one of these answers FILE_CHANGED: it was edited after the decision read it. */
  changed: Set<string>
  /**
   * A look at one of these is refused as the OS refuses a path in a folder it may not read (measured on Claude Code
   * 2.1.332, 2026-11-28): stat, read and list reject with "<path> failed: EACCES", and exists answers false.
   */
  refuse: Set<string>
  /** A link that leads nowhere at each of these (measured): stat answers kind other with its own size, exists false, a read ENOENT. */
  dangling: Set<string>
  /** A look a hook above holds back: stat answers the unknown shape the types of $.fs.stat describe. */
  heldBack: Set<string>
  /** A script of one of these kinds, or one changing one of these files, exits 1, as a script that could not do its job. */
  failing: Set<string>
  runs: Run[]
  fsWrites: string[]
  /** The names $.env.get was asked for, in order, and every $.env.set as [name, value] (the path function, TRDD-20HF9816). */
  envGets: string[]
  envSets: [string, string | undefined][]
  /** How $.env.set answers: made (and env changed), resolved with a deny of the engine, or rejected with a deny of a hook. */
  envSet: 'made' | 'held' | 'rejected'
}

/** The script a run started, by a phrase of its text (the probe by its own text). */
function kindOf(script: string): string {
  if (script === 'const v = process.versions; v.node.split(".")[0] + " " + v.modules') return 'probe'
  if (script.includes('const done = (held) =>')) return 'take'
  if (script.includes('at release; left in place')) return 'free'
  if (script.includes('entries(process.argv[1], true)')) return 'folders'
  if (script.includes('function backupFile(')) return 'replace'
  if (script.includes('fs.unlinkSync(file)')) return 'remove'
  return `unknown: ${script.slice(0, 40)}`
}

function relOf(w: World, path: string): string | null {
  return w.root !== '' && path.startsWith(`${w.root}/`) ? path.slice(w.root.length + 1) : null
}

function textOf(w: World, path: string): string | undefined {
  const rel = relOf(w, path)
  if (rel !== null) return w.rootFiles.get(rel)
  return w.files.get(path) ?? (w.nodes.has(path) ? '#!node' : undefined)
}

/** The entries right under a folder, from the maps: name, whether a regular file, and its mode. */
function children(w: World, dir: string): { name: string; file: boolean; mode: number }[] {
  const rel = dir === w.root ? '' : relOf(w, dir)
  const keys = rel === null ? [...w.files.keys()].filter((k) => k.startsWith(`${dir}/`)).map((k) => k.slice(dir.length + 1)) : [...w.rootFiles.keys()].filter((k) => rel === '' || k.startsWith(`${rel}/`)).map((k) => (rel === '' ? k : k.slice(rel.length + 1)))
  const out = new Map<string, { name: string; file: boolean; mode: number }>()
  for (const k of keys) {
    const name = k.split('/')[0] ?? k
    const isFile = !k.includes('/')
    const full = rel === null ? `${dir}/${name}` : rel === '' ? name : `${rel}/${name}`
    const mode = isFile ? ((rel === null ? w.modes.get(full) : w.rootModes.get(full)) ?? 0o644) : 0o755
    out.set(name, { name, file: isFile, mode })
  }
  return [...out.values()].sort((a, b) => (a.name < b.name ? -1 : 1))
}

const isDir = (w: World, path: string): boolean => path === w.root || w.existing.has(path) || children(w, path).length > 0
const missing = (path: string): { deny: string } => ({ deny: `${path} failed: ENOENT` })
const refused = (path: string): { deny: string } => ({ deny: `${path} failed: EACCES` })
const ran = (exitCode: number, stdout = '', stderr = ''): { value: Record<string, unknown> } => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } })

/** What the script would do to the maps. */
function script(w: World, kind: string, args: string[], stdin: string | undefined): { value: Record<string, unknown> } {
  if (w.failing.has(kind) || ((kind === 'replace' || kind === 'remove') && w.failing.has(args[2] ?? ''))) return ran(1, '', `${kind}: EACCES: permission denied`)
  if (kind === 'take') {
    if (w.holder !== null) return ran(0, JSON.stringify({ token: null, notes: [`another session holds ${args[0]} (pid 555); skipped this session`] }))
    w.holder = TOKEN
    return ran(0, JSON.stringify({ token: TOKEN, notes: [] }))
  }
  if (kind === 'free') {
    if (w.holder !== args[1]) return ran(0, JSON.stringify({ notes: [`${args[0]} holds another session token at release; left in place`] }))
    w.holder = null
    return ran(0, JSON.stringify({ notes: [] }))
  }
  if (kind === 'folders') {
    const [from = '', to = ''] = args
    return ran(0, JSON.stringify({ from: children(w, from), to: children(w, to) }))
  }
  w.changes += 1
  if (w.changes === w.loseAt) w.holder = 'b'.repeat(32)
  const [lock = '', token, file = '', mode] = args
  if (w.holder !== token) return ran(4, '', `the lock ${lock} no longer holds the token of this session`)
  const changedArg = kind === 'replace' ? args[4] : args[3]
  if (w.changed.has(file) && changedArg !== '*') return ran(5, '', `${file} changed after it was read; left as it is`)
  if (kind === 'remove') {
    w.files.delete(file)
    return ran(0, '{}')
  }
  let backup: { path: string; deduped: boolean } | null = null
  if (args[5] === '1') {
    backup = { path: `${file}.bak-20261128_130000+0100`, deduped: false }
    w.files.set(backup.path, w.files.get(file) ?? '')
  }
  w.files.set(file, stdin ?? '')
  w.modes.set(file, mode === '' || mode === undefined ? 0o644 : parseInt(mode, 8))
  w.dangling.delete(file)
  return ran(0, JSON.stringify({ backup }))
}

/** A Mac with the plugin's two tools, one rule and one reference, and nothing installed yet; Node 26 on PATH. */
function world(on: any): World {
  const w: World = {
    root: '',
    rootFiles: new Map([
      ['setup.config.json', JSON.stringify(CONFIG)],
      ['.claude-plugin/plugin.json', JSON.stringify({ name: PLUGIN, version: '0.1.0' })],
      ['rules/kanban.md', 'Kanban rule. See {{3P_DATA_DIR}}/rules-reference/kanban-full.md and run {{3P_BIN_DIR}}/trddgrep.\n'],
      ['rules/references/kanban-full.md', 'Kanban reference. Data dir: {{3P_DATA_DIR}}/rules-reference/\n'],
      ['bin/trddgrep', '#!/usr/bin/env bash\n'],
      ['bin/prrdgrep', '#!/usr/bin/env bash\n'],
      ['bin/trddgrep.mjs', 'import "./lib/trddgrep.mjs"\n'],
      ['bin/lib/trddgrep.mjs', 'bundle'],
    ]),
    rootModes: new Map([
      ['bin/trddgrep', 0o755],
      ['bin/prrdgrep', 0o755],
    ]),
    files: new Map(),
    modes: new Map(),
    existing: new Set([HOME]),
    env: { PATH, HOME },
    hookEnv: { CLAUDE_PLUGIN_DATA: DATA, CLAUDE_PID: '777' },
    nodes: new Map([[NODE, '26 147']]),
    holder: null,
    loseAt: 0,
    changes: 0,
    changed: new Set(),
    refuse: new Set(),
    dangling: new Set(),
    heldBack: new Set(),
    failing: new Set(),
    runs: [],
    fsWrites: [],
    envGets: [],
    envSets: [],
    envSet: 'made',
    logs: [],
    said: [],
    frame: [],
    ticks: [],
    // WHY the bundles and deps off: this file tests the shims and the rules; plugin-setup-io.test.ts tests those two. WHY
    // path off: it would change PATH after every run here; the rows of the path function (TRDD-20HF9816) switch it on.
    off: new Set(['plugin-setup.bundles', 'plugin-setup.deps', 'plugin-setup.path']),
    clock: mock.clock(on, { now: Date.UTC(2026, 10, 28, 12, 0, 0) }),
  }
  on('session.start', () => ({ cwd: '/work' }))
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25.0.0', machine: 'arm64', packageManagers: [], runtimes: [] } }))
  on('session.cwd', () => ({ value: '/work' }))
  on('process.hookEnv', () => ('deny' in w.hookEnv ? { deny: w.hookEnv.deny } : { value: { ...w.hookEnv, CLAUDE_PLUGIN_ROOT: w.root } }))
  on('env.get', ($: any, e: any) => {
    w.envGets.push(String(e.name))
    return { value: w.env[e.name] }
  })
  on('env.set', ($: any, e: any) => {
    const name = String(e.name)
    const value = e.value === undefined ? undefined : String(e.value)
    w.envSets.push([name, value])
    if (w.envSet === 'rejected') return { deny: `a hook refused ${name}` }
    if (w.envSet === 'held') return { value: { deny: `the organization holds ${name}` } }
    if (value === undefined) delete w.env[name]
    else w.env[name] = value
    return { value: {} }
  })
  // The ui.log lines, the switches and the calls the other mods make at the start (./plugin-setup-world.ts).
  answerSetupHost(on, w, FRAME)
  on('fs.stat', ($: any, e: any) => {
    const path = String(e.path)
    if (w.refuse.has(path)) return refused(path)
    if (w.heldBack.has(path)) return { value: { kind: 'other', size: 0, mtimeMs: 0, isLink: true } }
    if (w.dangling.has(path)) return { value: { kind: 'other', size: 150, mtimeMs: 1795880097116, isLink: true } }
    // realPath only when asked, as the host answers it.
    const real = e.resolve === true ? { realPath: path } : {}
    const text = textOf(w, path)
    if (text !== undefined) return { value: { kind: 'file', size: text.length, mtimeMs: 0, isLink: false, ...real } }
    if (isDir(w, path)) return { value: { kind: 'dir', size: 0, mtimeMs: 0, isLink: false, ...real } }
    return missing(path)
  })
  on('fs.exists', ($: any, e: any) => {
    const path = String(e.path)
    // WHY false for a refused path: the host answered so (measured 2026-11-28), which is why rules-io.ts uses stat.
    if (w.refuse.has(path) || w.dangling.has(path)) return { value: false }
    return { value: textOf(w, path) !== undefined || isDir(w, path) }
  })
  on('fs.read', ($: any, e: any) => {
    const path = String(e.path)
    if (w.root === '' && path.endsWith('/setup.config.json')) w.root = path.slice(0, -'/setup.config.json'.length)
    if (w.refuse.has(path)) return refused(path)
    const text = w.dangling.has(path) ? undefined : textOf(w, path)
    if (text === undefined) return missing(path)
    return e.as === 'bytes' ? { value: { base64: btoa(text) } } : { value: text }
  })
  on('fs.list', ($: any, e: any) => {
    const path = String(e.path)
    if (w.refuse.has(path)) return refused(path)
    return isDir(w, path) ? { value: children(w, path).map((c) => ({ name: c.name, kind: c.file ? 'file' : 'dir', size: 0, mtimeMs: 0, isLink: false })) } : missing(path)
  })
  on('fs.write', ($: any, e: any) => {
    w.fsWrites.push(String(e.path))
    return { value: undefined }
  })
  on('process.run', ($: any, e: any) => {
    const argv = [...e.argv].map(String)
    const kind = argv[1] === '-p' || argv[1] === '-e' ? kindOf(argv[2] ?? '') : 'other'
    w.runs.push({ kind, args: kind === 'probe' ? [argv[0] ?? ''] : argv.slice(3), stdin: e.init?.stdin, timeoutMs: e.init?.timeoutMs })
    if (kind === 'probe') {
      const answer = w.nodes.get(argv[0] ?? '')
      return answer === undefined ? { deny: `$.process.run(${argv[0]}) failed to start: ENOENT` } : ran(0, `${answer}\n`)
    }
    if (argv[0] !== NODE) return ran(127, '', `ran with ${argv[0]}`)
    return script(w, kind, argv.slice(3), e.init?.stdin)
  })
  return w
}

const kinds = (w: World): string[] => w.runs.map((r) => r.kind)
const run = (kind: string, args: string[], stdin?: string): Run => ({ kind, args, stdin, timeoutMs: SHORT })

/** The shim the mod writes when its config does not opt in to a DATA export. */
function shim(root: string, name: string): string {
  return [
    '#!/usr/bin/env bash',
    `# ${PLUGIN}:data-bin-shim version=0.1.0`,
    `# baked-root=${JSON.stringify(root)}`,
    `# Frozen path to the ${name} launcher of ${PLUGIN}, rewritten by the plugin-setup mod at session start; do not edit.`,
    `launcher='${root}/bin/${name}'`,
    'if [ ! -f "$launcher" ] || [ ! -x "$launcher" ]; then',
    `  printf '%s\\n' "${PLUGIN}: $launcher is missing (the plugin was updated or removed); start a new Claude Code session to refresh this shim" >&2`,
    '  exit 2',
    'fi',
    'exec "$launcher" "$@"',
    '',
  ].join('\n')
}

/** A first session start installs everything (the root is learned at its first read); its runs and lines are dropped. */
async function install($: any, w: World): Promise<void> {
  await fire($, w)
  w.runs = []
  w.logs = []
}

test('a first session writes both shims, the reference and the rule, under the lock, with the session pid in it', SLOW, async ($, on) => {
  const w = world(on)
  await fire($, w)
  expect(w.runs).toEqual([
    run('probe', [NODE]),
    run('take', [LOCK, '777', '120000']),
    run('folders', [`${w.root}/bin`, BIN]),
    run('replace', [LOCK, TOKEN, `${BIN}/prrdgrep`, '755', '-', '0'], shim(w.root, 'prrdgrep')),
    run('replace', [LOCK, TOKEN, `${BIN}/trddgrep`, '755', '-', '0'], shim(w.root, 'trddgrep')),
    run('replace', [LOCK, TOKEN, REF, '', '-', '0'], REF_COPY),
    run('replace', [LOCK, TOKEN, RULE, '', '-', '0'], RULE_COPY),
    run('free', [LOCK, TOKEN]),
  ])
  expect(w.logs).toEqual(seen(w, [
    'shims: updated',
    `detail: tool shims in ${BIN}: written prrdgrep, trddgrep`,
    'rules: updated',
    `${PLUGIN} setup: installed or updated: kanban-full.md, kanban.md`,
    'detail: installed or updated: kanban-full.md, kanban.md',
    'detail: 0 file(s) already current',
  ]))
  expect(w.fsWrites).toEqual([])
  expect(w.holder).toBe(null)
})

test('one run as hooks/index.ts logs it: the bundles first and deps last, switched off; the outcomes, the detail and the end to the debug log alone; the report lines to the transcript; every line masked', SLOW, async ($, on) => {
  const w = world(on)
  await fire($, w)
  expect(w.said).toEqual([
    { text: 'plugin-setup: bundles: off', to: 'debug' },
    { text: 'plugin-setup: shims: updated', to: 'debug' },
    { text: `plugin-setup: detail: tool shims in ~/.claude/plugins/data/${PLUGIN}-inline/bin: written prrdgrep, trddgrep`, to: 'debug' },
    { text: 'plugin-setup: rules: updated', to: 'debug' },
    { text: `${PLUGIN} setup: installed or updated: kanban-full.md, kanban.md`, to: 'transcript' },
    { text: 'plugin-setup: detail: installed or updated: kanban-full.md, kanban.md', to: 'debug' },
    { text: 'plugin-setup: detail: 0 file(s) already current', to: 'debug' },
    { text: 'plugin-setup: path: off', to: 'debug' },
    { text: 'plugin-setup: deps: off', to: 'debug' },
    { text: 'plugin-setup: done', to: 'debug' },
  ])
})

test('a session start with everything current runs four commands and writes nothing', SLOW, async ($, on) => {
  const w = world(on)
  await fire($, w)
  w.runs = []
  w.logs = []
  await fire($, w)
  expect(w.runs).toEqual([run('probe', [NODE]), run('take', [LOCK, '777', '120000']), run('folders', [`${w.root}/bin`, BIN]), run('free', [LOCK, TOKEN])])
  expect(w.logs).toEqual(seen(w, ['shims: none', 'rules: none', 'detail: 2 file(s) already current']))
})

test('a lock another session holds: this session changes nothing and leaves the lock', SLOW, async ($, on) => {
  const w = world(on)
  w.holder = 'c'.repeat(32)
  await fire($, w)
  expect(kinds(w)).toEqual(['probe', 'take'])
  const note = `detail: lock: another session holds ${LOCK} (pid 555); skipped this session`
  expect(w.logs).toEqual(seen(w, ['shims: busy', note, 'rules: busy', note]))
  expect(w.holder).toBe('c'.repeat(32))
})

test('with no DATA nothing runs, and the line is said once', SLOW, async ($, on) => {
  const w = world(on)
  w.hookEnv = { deny: 'no data dir' }
  await fire($, w)
  const line = `${PLUGIN} setup: the plugin data dir is not known, so no rule, reference or tool shim was installed or updated (a guessed path is never written)`
  expect(w.logs).toEqual(seen(w, ['shims: skip', line, 'rules: skip', `detail: ${line}`]))
  expect(w.runs).toEqual([])
})

test('with no Node 18 or newer nothing is installed; a Node 16 is probed and passed over', SLOW, async ($, on) => {
  const w = world(on)
  w.nodes = new Map([[NODE, '16 93']])
  await fire($, w)
  const line = `${PLUGIN} setup: no Node 18 or newer was found, so no rule, reference or tool shim was installed or updated`
  expect(w.logs).toEqual(seen(w, ['shims: skip', line, 'rules: skip', `detail: ${line}`]))
  expect(w.runs).toEqual([run('probe', [NODE])])
})

test('a plugin.json version that is not semver stops both before any command', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.set('.claude-plugin/plugin.json', JSON.stringify({ name: PLUGIN, version: '1.0' }))
  await fire($, w)
  const line = `${PLUGIN} setup: plugin.json version 1.0 is not semver, so no rule, reference or shim was installed or updated`
  expect(w.logs).toEqual(seen(w, ['shims: failed', line, 'rules: failed', `detail: ${line}`]))
  expect(w.runs).toEqual([])
})

test('an edited copy of a rule is backed up before it is replaced, and the person is told where', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  w.files.set(RULE, EDITED)
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace' && r.args[2] === RULE)).toEqual([run('replace', [LOCK, TOKEN, RULE, '', EDITED_SHA, '1'], RULE_COPY)])
  expect(w.files.get(`${RULE}.bak-20261128_130000+0100`)).toBe(EDITED)
  expect(w.logs.slice(-6)).toEqual(seen(w, [
    'rules: updated',
    `${PLUGIN} setup: installed or updated: kanban.md`,
    `${PLUGIN} setup: backed up ${RULE} to ${RULE}.bak-20261128_130000+0100 before overwriting it (your edit there no longer applies)`,
    'detail: installed or updated: kanban.md',
    `detail: backed up ${RULE} to ${RULE}.bak-20261128_130000+0100 before overwriting it (your edit there no longer applies)`,
    'detail: 1 file(s) already current',
  ]))
})

test('a same-named file without the marker is refused, told once, and kept in the record of refusals', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(RULE, 'mine\n')
  await fire($, w)
  const refused = `refused ${RULE}: same-named file without a ${PLUGIN} marker, left untouched`
  expect(w.files.get(RULE)).toBe('mine\n')
  expect(w.runs.filter((r) => r.kind === 'replace' && r.args[2] === NOTICES)).toEqual([run('replace', [LOCK, TOKEN, NOTICES, '', '*', '0'], `{"refusals":["${RULE}:${MINE_SHA}"]}\n`)])
  expect(w.logs).toContain(seen(w, `${PLUGIN} setup: ${refused}`))
  w.runs = []
  w.logs = []
  await fire($, w)
  expect(w.logs).toEqual(seen(w, ['shims: none', 'rules: none', `detail: ${refused}`, 'detail: 1 file(s) already current']))
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'free'])
})

test('a shared copy of this version naming another existing DATA dir is left; once that dir is gone it is rewritten', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  w.files.set(RULE, OTHER)
  w.existing.add(OTHER_DATA)
  await fire($, w)
  expect(w.files.get(RULE)).toBe(OTHER)
  expect(w.logs).toContain(seen(w, `detail: left ${RULE}: version 0.1.0 names another existing DATA dir`))
  w.existing.delete(OTHER_DATA)
  w.runs = []
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, RULE, '', OTHER_SHA, '0'], RULE_COPY)])
})

test('a stale shim is removed; one of a newer version at an existing root and an unmarked file are left', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  w.files.set(`${BIN}/oldtool`, OLD_SHIM)
  w.files.set(`${BIN}/newtool`, `#!/usr/bin/env bash\n# ${PLUGIN}:data-bin-shim version=9.9.9\n# baked-root="/new/cache/9.9.9"\n`)
  w.existing.add('/new/cache/9.9.9')
  w.files.set(`${BIN}/notes.txt`, 'mine\n')
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'remove')).toEqual([run('remove', [LOCK, TOKEN, `${BIN}/oldtool`, OLD_SHIM_SHA])])
  expect(w.files.has(`${BIN}/oldtool`)).toBe(false)
  expect(w.files.has(`${BIN}/newtool`)).toBe(true)
  expect(w.logs).toContain(seen(w, `detail: tool shims in ${BIN}: removed oldtool, left newtool (stale here but written by newer version 9.9.9), left notes.txt (no shim marker)`))
})

test('omitting dataDirEnv repairs a same-root shim once and leaves a same-version shim from another existing root', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  const here = `${BIN}/trddgrep`
  const there = `${BIN}/prrdgrep`
  const otherRoot = '/another/cache/0.1.0'
  const oldExport = `export EXAMPLE_DATA_DIR='${DATA}'\n`
  const oldHere = shim(w.root, 'trddgrep').replace('if [ ! -f', `${oldExport}if [ ! -f`)
  const oldThere = shim(otherRoot, 'prrdgrep').replace('if [ ! -f', `${oldExport}if [ ! -f`)
  w.existing.add(otherRoot)
  w.files.set(here, oldHere)
  w.files.set(there, oldThere)
  expect(w.modes.get(here)).toBe(0o755)
  expect(w.modes.get(there)).toBe(0o755)

  await fire($, w)
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(oldHere)))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const wanted = shim(w.root, 'trddgrep')
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, here, '755', sha, '0'], wanted)])
  expect(w.files.get(here)).toBe(wanted)
  expect(w.modes.get(here)).toBe(0o755)
  expect(w.files.get(there)).toBe(oldThere)
  expect(w.modes.get(there)).toBe(0o755)

  w.runs = []
  await fire($, w)
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'free'])
  expect(w.files.get(here)).toBe(wanted)
  expect(w.files.get(there)).toBe(oldThere)
})

test('a shim of this version with the wrong mode is rewritten, and the write names the bytes it replaces', SLOW, async ($, on) => {
  const w = world(on)
  await fire($, w)
  w.modes.set(`${BIN}/trddgrep`, 0o644)
  w.runs = []
  await fire($, w)
  const text = shim(w.root, 'trddgrep')
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('')
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, `${BIN}/trddgrep`, '755', sha, '0'], text)])
  expect(w.modes.get(`${BIN}/trddgrep`)).toBe(0o755)
})

test('a lock lost at the first write: nothing more is changed, the rules are left, and the lock of the other session stays', SLOW, async ($, on) => {
  const w = world(on)
  w.loseAt = 1
  await fire($, w)
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'replace', 'free'])
  const lost = `the lock ${LOCK} no longer holds the token of this session`
  expect(w.logs).toEqual(seen(w, [
    'shims: failed',
    `${PLUGIN} setup: error on shim ${BIN}/prrdgrep: ${lost}`,
    `detail: tool shims in ${BIN}: error prrdgrep (${lost})`,
    'rules: failed',
    `${PLUGIN} setup: the lock ${LOCK} no longer held the token of this session, so the rules were left to the session that holds it`,
    `detail: lock: ${LOCK} holds another session token at release; left in place`,
  ]))
  expect(w.holder).toBe('b'.repeat(32))
  expect(w.files.size).toBe(0)
})

test('a file edited after the decision read it is left, and decided again at the next session start', SLOW, async ($, on) => {
  const w = world(on)
  w.changed.add(RULE)
  await fire($, w)
  expect(w.files.has(RULE)).toBe(false)
  expect(w.logs).toContain(seen(w, `detail: left ${RULE}: ${RULE} changed after it was read; left as it is`))
  expect(w.logs).toContain(seen(w, 'rules: updated'))
  // The next session start decides it again; not changed meanwhile this time, it is written.
  w.changed.delete(RULE)
  w.runs = []
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, RULE, '', '-', '0'], RULE_COPY)])
  expect(w.files.get(RULE)).toBe(RULE_COPY)
})

test('a reference that cannot be rendered stops the rules after it, and both are said', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.set('rules/references/kanban-full.md', 'See {{UNKNOWN}}\n')
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`])
  expect(w.logs.slice(2)).toEqual(seen(w, [
    'rules: failed',
    `${PLUGIN} setup: error on ${REF}: an unsubstituted {{ token is left in the shipped text`,
    `${PLUGIN} setup: a file of an earlier group failed to install, so the groups after it were not installed or updated this session`,
    `detail: error on ${REF}: an unsubstituted {{ token is left in the shipped text`,
    'detail: a file of an earlier group failed to install, so the groups after it were not installed or updated this session',
    'detail: 0 file(s) already current',
  ]))
})

test('CLAUDE_CONFIG_DIR moves the rules, as Claude Code reads them from there', SLOW, async ($, on) => {
  const w = world(on)
  w.env.CLAUDE_CONFIG_DIR = '  /cfg  '
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`, REF, '/cfg/rules/kanban.md'])
})

test('every function switched off makes no call at all, not even the read of the config', SLOW, async ($, on) => {
  const w = world(on)
  w.off.add('plugin-setup.shims')
  w.off.add('plugin-setup.rules')
  await fire($, w)
  // WHY no outcome line: with all five switches off the run ends before it loads anything (hooks/plugin-setup/start.ts).
  expect(w.logs).toEqual(['plugin-setup: every function is switched off'])
  expect(w.frame).toEqual(['plugin-setup: done'])
  expect(w.said).toEqual([
    { text: 'plugin-setup: every function is switched off', to: 'debug' },
    { text: 'plugin-setup: done', to: 'debug' },
  ])
  expect(w.root).toBe('')
  expect(w.runs).toEqual([])
})

test('the shims alone: no rule is looked at, and a stop before the lock is said by the shims', SLOW, async ($, on) => {
  const w = world(on)
  w.off.add('plugin-setup.rules')
  await fire($, w)
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'replace', 'replace', 'free'])
  expect(w.logs).toEqual(seen(w, ['shims: updated', `detail: tool shims in ${BIN}: written prrdgrep, trddgrep`, 'rules: off']))
  w.runs = []
  w.logs = []
  w.holder = 'c'.repeat(32)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, ['shims: busy', `detail: lock: another session holds ${LOCK} (pid 555); skipped this session`, 'rules: off']))
})

test('the rules alone: the shim folders are not looked at, and a stop before the lock is said by the rules', SLOW, async ($, on) => {
  const w = world(on)
  w.off.add('plugin-setup.shims')
  await fire($, w)
  expect(kinds(w)).toEqual(['probe', 'take', 'replace', 'replace', 'free'])
  expect(w.logs.slice(0, 2)).toEqual(seen(w, ['shims: off', 'rules: updated']))
  w.nodes = new Map()
  w.runs = []
  w.logs = []
  await fire($, w)
  expect(w.logs).toEqual(seen(w, ['shims: off', 'rules: skip', `${PLUGIN} setup: no Node 18 or newer was found, so no rule, reference or tool shim was installed or updated`]))
})

test('a folder where a rule goes is an error, and nothing is written through it', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(`${RULE}/inside.md`, 'x')
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`, REF])
  expect(w.logs).toContain(seen(w, 'rules: failed'))
  expect(w.logs).toContain(seen(w, `${PLUGIN} setup: error on ${RULE}: not a regular file`))
})

test('a reference the host refuses to look at is an error, so the rules after it are not installed', SLOW, async ($, on) => {
  const w = world(on)
  w.refuse.add(REF)
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`])
  expect(w.logs.slice(2, 5)).toEqual(seen(w, [
    'rules: failed',
    `${PLUGIN} setup: error on ${REF}: ${eacces('stat', REF)}`,
    `${PLUGIN} setup: a file of an earlier group failed to install, so the groups after it were not installed or updated this session`,
  ]))
})

// Change C (TRDD-P0F9IGRW): a look the host refuses never counts as gone (ruling 1), a rule folder that cannot be listed
// is an error (ruling 2), the record of refusals is never silent (item 3), and a link that leads nowhere at a rule
// destination stays a link (item 4); then the rows the review of B named.

/** The deny text of a look the kit refused, as $.fs.<call> rejects it. */
function eacces(call: string, path: string): string {
  return `${PLUGIN}: $.fs.${call}: ${path} failed: EACCES`
}
/** The line of a look that stops the shims and rules. */
const stopLine = (path: string, why: string): string => `${PLUGIN} setup: ${path} could not be checked (${why}), so the shims and rules stopped there`
const LOST = `the lock ${LOCK} no longer holds the token of this session`
const REFUSED = `refused ${RULE}: same-named file without a ${PLUGIN} marker, left untouched`

test('a shim whose baked root the host refuses to look at, or holds back, is kept, and the shims and rules stop there with one line', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  const newer = `#!/usr/bin/env bash\n# ${PLUGIN}:data-bin-shim version=9.9.9\n# baked-root="/new/cache/9.9.9"\n`
  w.files.set(`${BIN}/newtool`, newer)
  w.refuse.add('/new/cache/9.9.9')
  await fire($, w)
  const line = stopLine('/new/cache/9.9.9', eacces('stat', '/new/cache/9.9.9'))
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'free'])
  expect(w.files.get(`${BIN}/newtool`)).toBe(newer)
  expect(w.logs).toEqual(seen(w, ['shims: failed', line, 'rules: failed', `detail: ${line}`]))
  expect(w.holder).toBe(null)
  w.refuse.clear()
  w.heldBack.add('/new/cache/9.9.9')
  w.runs = []
  w.logs = []
  await fire($, w)
  const held = stopLine('/new/cache/9.9.9', 'the host held the look back')
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'free'])
  expect(w.files.get(`${BIN}/newtool`)).toBe(newer)
  expect(w.logs).toEqual(seen(w, ['shims: failed', held, 'rules: failed', `detail: ${held}`]))
})

test('a shim of this version whose baked root is a link that leads nowhere is rewritten, as install-rules.mjs read that root as gone', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  const old = shim('/gone/root', 'trddgrep')
  w.files.set(`${BIN}/trddgrep`, old)
  w.dangling.add('/gone/root')
  await fire($, w)
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(old)))].map((b) => b.toString(16).padStart(2, '0')).join('')
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, `${BIN}/trddgrep`, '755', sha, '0'], shim(w.root, 'trddgrep'))])
  expect(w.logs.slice(0, 2)).toEqual(seen(w, ['shims: updated', `detail: tool shims in ${BIN}: written trddgrep`]))
})

test('a DATA dir a shared copy names that the host refuses to look at stops the rules there, and the copy is left', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  w.files.set(RULE, OTHER)
  w.refuse.add(OTHER_DATA)
  await fire($, w)
  const line = stopLine(OTHER_DATA, eacces('stat', OTHER_DATA))
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'free'])
  expect(w.files.get(RULE)).toBe(OTHER)
  expect(w.logs).toEqual(seen(w, ['shims: none', 'rules: failed', line, 'detail: 1 file(s) already current']))
})

test('a look at DATA refused, or one at the home folder held back, stops both before the lock, and no command runs', SLOW, async ($, on) => {
  const w = world(on)
  w.refuse.add(DATA)
  await fire($, w)
  const line = stopLine(DATA, eacces('stat', DATA))
  expect(w.logs).toEqual(seen(w, ['shims: failed', line, 'rules: failed', `detail: ${line}`]))
  expect(w.runs).toEqual([])
  w.refuse.clear()
  w.heldBack.add(HOME)
  w.logs = []
  await fire($, w)
  const held = stopLine(HOME, 'the host held the look back')
  expect(w.logs).toEqual(seen(w, ['shims: failed', held, 'rules: failed', `detail: ${held}`]))
  expect(w.runs).toEqual([])
})

test('a rule folder the host refuses to list is an error that stops the groups after it; a missing folder is no files', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  const refs = `${w.root}/rules/references`
  w.refuse.add(refs)
  w.files.delete(RULE)
  await fire($, w)
  const stopped = 'a file of an earlier group failed to install, so the groups after it were not installed or updated this session'
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'free'])
  expect(w.logs).toEqual(seen(w, [
    'shims: none',
    'rules: failed',
    `${PLUGIN} setup: error on ${refs}: ${eacces('list', refs)}`,
    `${PLUGIN} setup: ${stopped}`,
    `detail: error on ${refs}: ${eacces('list', refs)}`,
    `detail: ${stopped}`,
    'detail: 0 file(s) already current',
  ]))
  w.refuse.clear()
  w.rootFiles.delete('rules/references/kanban-full.md')
  w.runs = []
  w.logs = []
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, RULE, '', '-', '0'], RULE_COPY)])
  expect(w.logs.slice(0, 2)).toEqual(seen(w, ['shims: none', 'rules: updated']))
})

test('a record of refusals the host refuses to read: every refusal is shown, the record is not written, and a line says why', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(RULE, 'mine\n')
  w.refuse.add(NOTICES)
  await fire($, w)
  const record = `${PLUGIN} setup: the record of refusals ${NOTICES} could not be read (${eacces('read', NOTICES)}), so every refusal was shown again and the record was not updated`
  expect(w.runs.filter((r) => r.args[2] === NOTICES)).toEqual([])
  expect(w.logs).toEqual(seen(w, [
    'shims: updated',
    `detail: tool shims in ${BIN}: written prrdgrep, trddgrep`,
    'rules: failed',
    `${PLUGIN} setup: installed or updated: kanban-full.md`,
    `${PLUGIN} setup: ${REFUSED}`,
    record,
    'detail: installed or updated: kanban-full.md',
    `detail: ${REFUSED}`,
    'detail: 0 file(s) already current',
  ]))
  w.logs = []
  await fire($, w)
  expect(w.logs).toEqual(seen(w, ['shims: none', 'rules: failed', `${PLUGIN} setup: ${REFUSED}`, record, `detail: ${REFUSED}`, 'detail: 1 file(s) already current']))
})

test('a record of refusals that cannot be written is said in the detail, and the refusal is shown again next time', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(RULE, 'mine\n')
  w.failing.add(NOTICES)
  await fire($, w)
  const notWritten = `detail: the record of refusals ${NOTICES} was not written (replace: EACCES: permission denied)`
  expect(w.logs.slice(2)).toEqual(seen(w, [
    'rules: updated',
    `${PLUGIN} setup: installed or updated: kanban-full.md`,
    `${PLUGIN} setup: ${REFUSED}`,
    'detail: installed or updated: kanban-full.md',
    `detail: ${REFUSED}`,
    'detail: 0 file(s) already current',
    notWritten,
  ]))
  w.logs = []
  await fire($, w)
  expect(w.logs).toEqual(seen(w, ['shims: none', 'rules: none', `${PLUGIN} setup: ${REFUSED}`, `detail: ${REFUSED}`, 'detail: 1 file(s) already current', notWritten]))
})

test('the record of refusals is rewritten empty once the refused file is gone', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(RULE, 'mine\n')
  await fire($, w)
  w.files.delete(RULE)
  w.runs = []
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, RULE, '', '-', '0'], RULE_COPY), run('replace', [LOCK, TOKEN, NOTICES, '', '*', '0'], '{"refusals":[]}\n')])
})

test('a link that leads nowhere where a rule goes is an error, and it is not written through or replaced', SLOW, async ($, on) => {
  const w = world(on)
  w.dangling.add(RULE)
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`, REF])
  expect(w.files.has(RULE)).toBe(false)
  expect(w.logs).toContain(seen(w, `${PLUGIN} setup: error on ${RULE}: not a regular file`))
})

test('a lock lost during the rules: the rules after it are not looked at, and the record of refusals is not written', SLOW, async ($, on) => {
  const w = world(on)
  // Three rules: kanban.md is refused (no change), mm.md is the fourth change and loses the lock, zz.md comes after.
  w.rootFiles.set('rules/mm.md', 'Second rule.\n')
  w.rootFiles.set('rules/zz.md', 'Third rule.\n')
  w.files.set(RULE, 'mine\n')
  w.loseAt = 4
  await fire($, w)
  const mm = `${HOME}/.claude/rules/mm.md`
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`, REF, mm])
  expect(kinds(w).at(-1)).toBe('free')
  expect(w.files.has(NOTICES)).toBe(false)
  expect(w.logs.slice(2)).toEqual(seen(w, [
    'rules: failed',
    `${PLUGIN} setup: installed or updated: kanban-full.md`,
    `${PLUGIN} setup: ${REFUSED}`,
    `${PLUGIN} setup: error on ${mm}: ${LOST}`,
    'detail: installed or updated: kanban-full.md',
    `detail: ${REFUSED}`,
    `detail: error on ${mm}: ${LOST}`,
    'detail: 0 file(s) already current',
    `detail: lock: ${LOCK} holds another session token at release; left in place`,
  ]))
})

test('a lock lost at the removal of a stale shim: the shim stays, and the rules are left', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  w.files.set(`${BIN}/oldtool`, OLD_SHIM)
  w.loseAt = w.changes + 1
  await fire($, w)
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'remove', 'free'])
  expect(w.files.get(`${BIN}/oldtool`)).toBe(OLD_SHIM)
  expect(w.logs).toEqual(seen(w, [
    'shims: failed',
    `${PLUGIN} setup: error on shim ${BIN}/oldtool: ${LOST}`,
    `detail: tool shims in ${BIN}: error oldtool (${LOST})`,
    'rules: failed',
    `${PLUGIN} setup: the lock ${LOCK} no longer held the token of this session, so the rules were left to the session that holds it`,
    `detail: lock: ${LOCK} holds another session token at release; left in place`,
  ]))
})

test('a shim edited after the decision read it is left, and the change is said in the detail', SLOW, async ($, on) => {
  const w = world(on)
  await install($, w)
  w.modes.set(`${BIN}/trddgrep`, 0o644)
  w.changed.add(`${BIN}/trddgrep`)
  await fire($, w)
  expect(w.logs).toEqual(seen(w, [
    'shims: none',
    `detail: tool shims in ${BIN}: left trddgrep (${BIN}/trddgrep changed after it was read; left as it is)`,
    'rules: none',
    'detail: 2 file(s) already current',
  ]))
  expect(w.modes.get(`${BIN}/trddgrep`)).toBe(0o644)
})

test('a file under a tool name with no shim marker is left as the person wrote it', SLOW, async ($, on) => {
  const w = world(on)
  w.files.set(`${BIN}/trddgrep`, 'my own trddgrep\n')
  w.modes.set(`${BIN}/trddgrep`, 0o755)
  await fire($, w)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, REF, RULE])
  expect(w.files.get(`${BIN}/trddgrep`)).toBe('my own trddgrep\n')
  expect(w.logs.slice(0, 2)).toEqual(seen(w, ['shims: updated', `detail: tool shims in ${BIN}: written prrdgrep, left trddgrep (no shim marker)`]))
})

test('stops before the lock: a plugin.json that cannot be read, no home folder, a lock that cannot be taken', SLOW, async ($, on) => {
  const w = world(on)
  w.rootFiles.delete('.claude-plugin/plugin.json')
  await fire($, w)
  const manifest = `${w.root}/.claude-plugin/plugin.json`
  const said = (line: string): string[] => ['shims: failed', line, 'rules: failed', `detail: ${line}`]
  const tail = ', so no rule, reference or tool shim was installed or updated'
  expect(w.logs).toEqual(seen(w, said(`${PLUGIN} setup: ${manifest} could not be read (${PLUGIN}: $.fs.read: ${manifest} failed: ENOENT)${tail}`)))
  expect(w.runs).toEqual([])
  w.rootFiles.set('.claude-plugin/plugin.json', JSON.stringify({ name: PLUGIN, version: '0.1.0' }))
  delete w.env.HOME
  w.logs = []
  await fire($, w)
  // With no home folder the session start of three other mods says so first: each masks without it (hooks/index.ts).
  const noHome = 'Neither HOME nor USERPROFILE is set, so the profile files cannot be placed.'
  expect(w.logs).toEqual([
    `mods-debug-log: start failed: Error: ${noHome}`,
    `mods-switches: the home folder could not be read, so a mod's notice error is masked without it: ${noHome}`,
    `permission-mode: the home folder could not be read, so a reason is masked without it: ${noHome}`,
    ...seen(w, said(`${PLUGIN} setup: the home folder is not known (HOME and USERPROFILE are unset)${tail}`)),
  ])
  expect(w.runs).toEqual([])
  w.env.HOME = HOME
  w.failing.add('take')
  w.logs = []
  await fire($, w)
  expect(w.logs).toEqual(seen(w, said(`${PLUGIN} setup: the lock ${LOCK} could not be taken (take: EACCES: permission denied)${tail}`)))
  expect(kinds(w)).toEqual(['probe', 'take'])
})

// The test above failed once under a load of about 280 by one line of the kanban-live timer: untilDone moves the mock
// clock a second per round while a run has not ended, so how many ticks of that timer (every 3 s) fire depends on the
// load. Its lines are kept apart (plugin-setup-world.ts, ticks), so no assertion of these files depends on it.
test('a line of the kanban-live timer is kept apart from the lines the tests assert, however far the clock moved', SLOW, async ($, on) => {
  const w = world(on)
  delete w.env.HOME
  await fire($, w)
  const logs = [...w.logs]
  const said = [...w.said]
  for (let tick = 0; tick < 4; tick++) await w.clock.advance(3000)
  await w.clock.settle()
  expect(w.logs).toEqual(logs)
  expect(w.said).toEqual(said)
  expect(w.ticks.some((line) => line.startsWith('kanban-live: no report reached the kanban helper'))).toBe(true)
})

test('a lock that cannot be freed is said in the detail of the last function, and the changes stand', SLOW, async ($, on) => {
  const w = world(on)
  w.failing.add('free')
  await fire($, w)
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'replace', 'replace', 'replace', 'replace', 'free'])
  expect(w.logs.at(-1)).toBe(seen(w, `detail: lock: could not free ${LOCK} (free: EACCES: permission denied)`))
  expect(w.logs).toContain(seen(w, 'rules: updated'))
  expect(w.files.get(RULE)).toBe(RULE_COPY)
})

// TRDD-20HF9816 (GitHub issue 53): the path function puts the folder the shims function wrote first on PATH, once, right
// after the shims and the rules. Whatever keeps it from acting, a refusal of $.env.set included, is said in the debug log
// alone and never fails the setup.

/** A world with the path function switched on. */
function pathWorld(on: any): World {
  const w = world(on)
  w.off.delete('plugin-setup.path')
  return w
}

test('path: the shim folder goes first on PATH after the shims and the rules, and a second start writes nothing', SLOW, async ($, on) => {
  const w = pathWorld(on)
  await fire($, w)
  expect(w.envSets).toEqual([['PATH', `${BIN}:${PATH}`]])
  expect(w.said.slice(-4)).toEqual([
    { text: 'plugin-setup: path: set', to: 'debug' },
    { text: seen(w, `detail: ${BIN} is now the first entry of PATH`), to: 'debug' },
    { text: 'plugin-setup: deps: off', to: 'debug' },
    { text: 'plugin-setup: done', to: 'debug' },
  ])
  w.logs = []
  await fire($, w)
  expect(w.envSets).toEqual([['PATH', `${BIN}:${PATH}`]])
  expect(w.logs).toEqual(seen(w, ['shims: none', 'rules: none', 'detail: 2 file(s) already current', 'path: none', `detail: ${BIN} is already the first entry of PATH`]))
})

test('path: a deny of $.env.set, held by the engine or refused by a hook, is a debug line, never a line for the person nor a failed setup', SLOW, async ($, on) => {
  const w = pathWorld(on)
  w.envSet = 'held'
  await install($, w)
  w.said = []
  await fire($, w)
  expect(w.said.filter((line) => line.text.startsWith('plugin-setup: path') || line.text.includes('PATH'))).toEqual([
    { text: 'plugin-setup: path: refused', to: 'debug' },
    { text: 'plugin-setup: detail: PATH was not set (the organization holds PATH)', to: 'debug' },
  ])
  expect(w.said.filter((line) => line.to !== 'debug')).toEqual([])
  w.envSet = 'rejected'
  w.said = []
  await fire($, w)
  expect(w.said.filter((line) => line.text.startsWith('plugin-setup: path') || line.text.includes('PATH'))).toEqual([
    { text: 'plugin-setup: path: refused', to: 'debug' },
    { text: `plugin-setup: detail: PATH was not set (${PLUGIN}: $.env.set: a hook refused PATH)`, to: 'debug' },
  ])
  expect(w.said.filter((line) => line.to !== 'debug')).toEqual([])
  expect(w.env.PATH).toBe(PATH)
})

test('path: nothing in a session of the AI Maestro harness, and AID_AUTH is never read', SLOW, async ($, on) => {
  const w = pathWorld(on)
  w.env.AIM_AGENT_NAME = 'orchestrator'
  w.env.AID_AUTH = 'a-credential'
  await install($, w)
  await fire($, w)
  expect(w.envSets).toEqual([])
  expect(w.logs.slice(-2)).toEqual(seen(w, ['path: skip', 'detail: AIM_AGENT_NAME is set: in a session of the AI Maestro harness its own launcher must keep answering the bare names']))
  expect(w.envGets).toContain('AIM_AGENT_NAME')
  expect(w.envGets).not.toContain('AID_AUTH')
})

// The launcher of AI Maestro (Emasoft/ai-maestro pull request 193) runs this plugin's tools when AIM_AGENT_NAME is empty
// or unset ([ -z "${AIM_AGENT_NAME:-}" ]): an empty value is no harness session there, so it is none here either.
test('path: an AIM_AGENT_NAME set to an empty text is no harness session: the shim folder goes first on PATH', SLOW, async ($, on) => {
  const w = pathWorld(on)
  w.env.AIM_AGENT_NAME = ''
  await fire($, w)
  expect(w.envSets).toEqual([['PATH', `${BIN}:${PATH}`]])
  expect(w.envGets).toContain('AIM_AGENT_NAME')
})

test('path: nothing when the shims function left a tool without its shim, stopped, or is switched off', SLOW, async ($, on) => {
  const w = pathWorld(on)
  // A file of somebody else under the name of a tool: the shims function leaves it, so the bare name would run it.
  w.files.set(`${BIN}/trddgrep`, '#!/bin/sh\necho mine\n')
  await fire($, w)
  expect(w.envSets).toEqual([])
  expect(w.logs.slice(-2)).toEqual(seen(w, ['path: skip', `detail: the shims function left trddgrep without a shim of this copy in ${BIN}`]))
  w.files.delete(`${BIN}/trddgrep`)
  w.holder = 'c'.repeat(32)
  w.logs = []
  await fire($, w)
  expect(w.envSets).toEqual([])
  expect(w.logs.slice(-2)).toEqual(seen(w, ['path: skip', 'detail: the shims function stopped before it had checked the shim of every tool']))
  w.holder = null
  w.off.add('plugin-setup.shims')
  w.logs = []
  await fire($, w)
  expect(w.envSets).toEqual([])
  expect(w.logs.slice(-2)).toEqual(seen(w, ['path: skip', 'detail: the shims function is switched off']))
})

test('path: switched off, it makes no call at all; with every other function off too, the run ends before it loads anything', SLOW, async ($, on) => {
  const w = world(on)
  await fire($, w)
  expect(w.envSets).toEqual([])
  expect(w.envGets).not.toContain('AIM_AGENT_NAME')
  w.off.delete('plugin-setup.path')
  w.off.add('plugin-setup.shims')
  w.off.add('plugin-setup.rules')
  w.logs = []
  w.runs = []
  w.envGets = []
  await fire($, w)
  expect(w.logs).toEqual(['plugin-setup: every function is switched off but path, which needs the shims'])
  expect(w.runs).toEqual([])
  expect(w.envSets).toEqual([])
})
