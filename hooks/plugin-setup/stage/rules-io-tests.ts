// Wiring tests of the shims and rules I/O (hooks/plugin-setup/rules-io.ts, TRDD-P0F9IGRW increment 5c). Each test fires
// session.start through the stage's hooks module, hooks/plugin-setup/stage/rules-harness.ts, and reads what the setup
// asked of the host: every $.process.run (which script, its arguments, its stdin, its timeout) and the harness's ui.log
// lines.
//
// WHY not a *.test.ts, and here: as stage/io-tests.ts says, the kit runs every *.test.ts through the module hooks.json
// lists, and hooks/index.ts does not call the setup until 5d. A stage runs these: .claude-plugin/plugin.json,
// hooks/plugin-setup/logic.ts, register.ts and rules-io.ts, this stage folder, this file copied in as
// hooks/tests/plugin-setup-rules-io.test.ts, and a hooks/hooks.json of exactly
// { "modules": ["./plugin-setup/stage/rules-harness.ts"] }. 5d moves this file to hooks/tests/ and removes the harness.
//
// No script runs here: the kit answers each $.process.run, and the stub does to this file's maps what the script would do
// (tests/plugin-setup-scripts.test.mjs runs the scripts themselves). A script is told by a phrase of its own text. Every
// expected argument and line is written out, so a changed command or text turns these red.
// cspell:ignore sysname argvs prrdgrep oldtool
import { expect, test } from 'claude-code/testing'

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
  schema: 1,
  plugin: PLUGIN,
  bundles: { '*': ['bin/lib/trddgrep.mjs'] },
  build: { script: 'scripts/build_tools.py', args: [] },
  deps: null,
  rules: {
    groups: [
      { from: 'rules/references', base: 'data', to: 'rules-reference', shared: false },
      { from: 'rules', base: 'config', to: 'rules', shared: true },
    ],
    tokens: { '3P_DATA_DIR': 'dataDir', '3P_BIN_DIR': 'binDir' },
  },
  shims: { from: 'bin', dir: 'bin', dataDirEnv: 'THREEP_DATA_DIR' },
}

type Run = { kind: string; args: string[]; stdin: string | undefined; timeoutMs: number | undefined }
type World = {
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
  /** A look at one of these is refused, as the host refuses a path its rules hold back. */
  refuse: Set<string>
  runs: Run[]
  fsWrites: string[]
  logs: string[]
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
const ran = (exitCode: number, stdout = '', stderr = ''): { value: Record<string, unknown> } => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } })

/** What the script would do to the maps. */
function script(w: World, kind: string, args: string[], stdin: string | undefined): { value: Record<string, unknown> } {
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
    runs: [],
    fsWrites: [],
    logs: [],
  }
  on('session.start', () => ({ cwd: '/work' }))
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '25.0.0', machine: 'arm64', packageManagers: [], runtimes: [] } }))
  on('session.cwd', () => ({ value: '/work' }))
  on('process.hookEnv', () => ('deny' in w.hookEnv ? { deny: w.hookEnv.deny } : { value: { ...w.hookEnv, CLAUDE_PLUGIN_ROOT: w.root } }))
  on('env.get', ($: any, e: any) => ({ value: w.env[e.name] }))
  on('ui.log', ($: any, e: any) => {
    w.logs.push(String(e.text))
    return { value: undefined }
  })
  on('fs.stat', ($: any, e: any) => {
    const path = String(e.path)
    if (w.refuse.has(path)) return { deny: 'EACCES: permission denied' }
    const text = textOf(w, path)
    if (text !== undefined) return { value: { kind: 'file', size: text.length, mtimeMs: 0, isLink: false, realPath: path } }
    if (isDir(w, path)) return { value: { kind: 'dir', size: 0, mtimeMs: 0, isLink: false, realPath: path } }
    return missing(path)
  })
  on('fs.exists', ($: any, e: any) => ({ value: textOf(w, String(e.path)) !== undefined || isDir(w, String(e.path)) }))
  on('fs.read', ($: any, e: any) => {
    const path = String(e.path)
    if (w.root === '' && path.endsWith('/setup.config.json')) w.root = path.slice(0, -'/setup.config.json'.length)
    const text = textOf(w, path)
    if (text === undefined) return missing(path)
    return e.as === 'bytes' ? { value: { base64: btoa(text) } } : { value: text }
  })
  on('fs.list', ($: any, e: any) => {
    const path = String(e.path)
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

const fire = ($: any): Promise<unknown> => $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
const kinds = (w: World): string[] => w.runs.map((r) => r.kind)
const run = (kind: string, args: string[], stdin?: string): Run => ({ kind, args, stdin, timeoutMs: SHORT })

/** The shim the mod writes for a tool, line by line as install-rules.mjs shimText wrote it, but for its fourth line. */
function shim(root: string, name: string): string {
  return [
    '#!/usr/bin/env bash',
    `# ${PLUGIN}:data-bin-shim version=0.1.0`,
    `# baked-root=${JSON.stringify(root)}`,
    `# Frozen path to the ${name} launcher of ${PLUGIN}, rewritten by the plugin-setup mod at session start; do not edit.`,
    `launcher='${root}/bin/${name}'`,
    `export THREEP_DATA_DIR='${DATA}'`,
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
  await fire($)
  w.runs = []
  w.logs = []
}

test('a first session writes both shims, the reference and the rule, under the lock, with the session pid in it', async ($, on) => {
  const w = world(on)
  await fire($)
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
  expect(w.logs).toEqual([
    'shims: updated',
    `detail: tool shims in ${BIN}: written prrdgrep, trddgrep`,
    'rules: updated',
    `${PLUGIN} setup: installed or updated: kanban-full.md, kanban.md`,
    'detail: installed or updated: kanban-full.md, kanban.md',
    'detail: 0 file(s) already current',
  ])
  expect(w.fsWrites).toEqual([])
  expect(w.holder).toBe(null)
})

test('a session start with everything current runs four commands and writes nothing', async ($, on) => {
  const w = world(on)
  await fire($)
  w.runs = []
  w.logs = []
  await fire($)
  expect(w.runs).toEqual([run('probe', [NODE]), run('take', [LOCK, '777', '120000']), run('folders', [`${w.root}/bin`, BIN]), run('free', [LOCK, TOKEN])])
  expect(w.logs).toEqual(['shims: none', 'rules: none', 'detail: 2 file(s) already current'])
})

test('a lock another session holds: this session changes nothing and leaves the lock', async ($, on) => {
  const w = world(on)
  w.holder = 'c'.repeat(32)
  await fire($)
  expect(kinds(w)).toEqual(['probe', 'take'])
  const note = `detail: lock: another session holds ${LOCK} (pid 555); skipped this session`
  expect(w.logs).toEqual(['shims: busy', note, 'rules: busy', note])
  expect(w.holder).toBe('c'.repeat(32))
})

test('with no DATA nothing runs, and the line is said once', async ($, on) => {
  const w = world(on)
  w.hookEnv = { deny: 'no data dir' }
  await fire($)
  const line = `${PLUGIN} setup: the plugin data dir is not known, so no rule, reference or tool shim was installed or updated (a guessed path is never written)`
  expect(w.logs).toEqual(['shims: skip', line, 'rules: skip', `detail: ${line}`])
  expect(w.runs).toEqual([])
})

test('with no Node 18 or newer nothing is installed; a Node 16 is probed and passed over', async ($, on) => {
  const w = world(on)
  w.nodes = new Map([[NODE, '16 93']])
  await fire($)
  const line = `${PLUGIN} setup: no Node 18 or newer was found, so no rule, reference or tool shim was installed or updated`
  expect(w.logs).toEqual(['shims: skip', line, 'rules: skip', `detail: ${line}`])
  expect(w.runs).toEqual([run('probe', [NODE])])
})

test('a plugin.json version that is not semver stops both before any command', async ($, on) => {
  const w = world(on)
  w.rootFiles.set('.claude-plugin/plugin.json', JSON.stringify({ name: PLUGIN, version: '1.0' }))
  await fire($)
  const line = `${PLUGIN} setup: plugin.json version 1.0 is not semver, so no rule, reference or shim was installed or updated`
  expect(w.logs).toEqual(['shims: failed', line, 'rules: failed', `detail: ${line}`])
  expect(w.runs).toEqual([])
})

test('an edited copy of a rule is backed up before it is replaced, and the person is told where', async ($, on) => {
  const w = world(on)
  await install($, w)
  w.files.set(RULE, EDITED)
  await fire($)
  expect(w.runs.filter((r) => r.kind === 'replace' && r.args[2] === RULE)).toEqual([run('replace', [LOCK, TOKEN, RULE, '', EDITED_SHA, '1'], RULE_COPY)])
  expect(w.files.get(`${RULE}.bak-20261128_130000+0100`)).toBe(EDITED)
  expect(w.logs.slice(-6)).toEqual([
    'rules: updated',
    `${PLUGIN} setup: installed or updated: kanban.md`,
    `${PLUGIN} setup: backed up ${RULE} to ${RULE}.bak-20261128_130000+0100 before overwriting it (your edit there no longer applies)`,
    'detail: installed or updated: kanban.md',
    `detail: backed up ${RULE} to ${RULE}.bak-20261128_130000+0100 before overwriting it (your edit there no longer applies)`,
    'detail: 1 file(s) already current',
  ])
})

test('a same-named file without the marker is refused, told once, and kept in the record of refusals', async ($, on) => {
  const w = world(on)
  w.files.set(RULE, 'mine\n')
  await fire($)
  const refused = `refused ${RULE}: same-named file without a ${PLUGIN} marker, left untouched`
  expect(w.files.get(RULE)).toBe('mine\n')
  expect(w.runs.filter((r) => r.kind === 'replace' && r.args[2] === NOTICES)).toEqual([run('replace', [LOCK, TOKEN, NOTICES, '', '*', '0'], `{"refusals":["${RULE}:${MINE_SHA}"]}\n`)])
  expect(w.logs).toContain(`${PLUGIN} setup: ${refused}`)
  w.runs = []
  w.logs = []
  await fire($)
  expect(w.logs).toEqual(['shims: none', 'rules: none', `detail: ${refused}`, 'detail: 1 file(s) already current'])
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'free'])
})

test('a shared copy of this version naming another existing DATA dir is left; once that dir is gone it is rewritten', async ($, on) => {
  const w = world(on)
  await install($, w)
  w.files.set(RULE, OTHER)
  w.existing.add(OTHER_DATA)
  await fire($)
  expect(w.files.get(RULE)).toBe(OTHER)
  expect(w.logs).toContain(`detail: left ${RULE}: version 0.1.0 names another existing DATA dir`)
  w.existing.delete(OTHER_DATA)
  w.runs = []
  await fire($)
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, RULE, '', OTHER_SHA, '0'], RULE_COPY)])
})

test('a stale shim is removed; one of a newer version at an existing root and an unmarked file are left', async ($, on) => {
  const w = world(on)
  await install($, w)
  w.files.set(`${BIN}/oldtool`, OLD_SHIM)
  w.files.set(`${BIN}/newtool`, `#!/usr/bin/env bash\n# ${PLUGIN}:data-bin-shim version=9.9.9\n# baked-root="/new/cache/9.9.9"\n`)
  w.existing.add('/new/cache/9.9.9')
  w.files.set(`${BIN}/notes.txt`, 'mine\n')
  await fire($)
  expect(w.runs.filter((r) => r.kind === 'remove')).toEqual([run('remove', [LOCK, TOKEN, `${BIN}/oldtool`, OLD_SHIM_SHA])])
  expect(w.files.has(`${BIN}/oldtool`)).toBe(false)
  expect(w.files.has(`${BIN}/newtool`)).toBe(true)
  expect(w.logs).toContain(`detail: tool shims in ${BIN}: removed oldtool, left newtool (stale here but written by newer version 9.9.9), left notes.txt (no shim marker)`)
})

test('a shim of this version with the wrong mode is rewritten, and the write names the bytes it replaces', async ($, on) => {
  const w = world(on)
  await fire($)
  w.modes.set(`${BIN}/trddgrep`, 0o644)
  w.runs = []
  await fire($)
  const text = shim(w.root, 'trddgrep')
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('')
  expect(w.runs.filter((r) => r.kind === 'replace')).toEqual([run('replace', [LOCK, TOKEN, `${BIN}/trddgrep`, '755', sha, '0'], text)])
  expect(w.modes.get(`${BIN}/trddgrep`)).toBe(0o755)
})

test('a lock lost at the first write: nothing more is changed, the rules are left, and the lock of the other session stays', async ($, on) => {
  const w = world(on)
  w.loseAt = 1
  await fire($)
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'replace', 'free'])
  const lost = `the lock ${LOCK} no longer holds the token of this session`
  expect(w.logs).toEqual([
    'shims: failed',
    `${PLUGIN} setup: error on shim ${BIN}/prrdgrep: ${lost}`,
    `detail: tool shims in ${BIN}: error prrdgrep (${lost})`,
    'rules: failed',
    `${PLUGIN} setup: the lock ${LOCK} no longer held the token of this session, so the rules were left to the session that holds it`,
    `detail: lock: ${LOCK} holds another session token at release; left in place`,
  ])
  expect(w.holder).toBe('b'.repeat(32))
  expect(w.files.size).toBe(0)
})

test('a file edited after the decision read it is left, and decided again at the next session start', async ($, on) => {
  const w = world(on)
  w.changed.add(RULE)
  await fire($)
  expect(w.files.has(RULE)).toBe(false)
  expect(w.logs).toContain(`detail: left ${RULE}: ${RULE} changed after it was read; left as it is`)
  expect(w.logs).toContain('rules: updated')
})

test('a reference that cannot be rendered stops the rules after it, and both are said', async ($, on) => {
  const w = world(on)
  w.rootFiles.set('rules/references/kanban-full.md', 'See {{UNKNOWN}}\n')
  await fire($)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`])
  expect(w.logs.slice(2)).toEqual([
    'rules: failed',
    `${PLUGIN} setup: error on ${REF}: an unsubstituted {{ token is left in the shipped text`,
    `${PLUGIN} setup: a file of an earlier group failed to install, so the groups after it were not installed or updated this session`,
    `detail: error on ${REF}: an unsubstituted {{ token is left in the shipped text`,
    'detail: a file of an earlier group failed to install, so the groups after it were not installed or updated this session',
    'detail: 0 file(s) already current',
  ])
})

test('CLAUDE_CONFIG_DIR moves the rules, as Claude Code reads them from there', async ($, on) => {
  const w = world(on)
  w.env.CLAUDE_CONFIG_DIR = '  /cfg  '
  await fire($)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`, REF, '/cfg/rules/kanban.md'])
})

test('both functions switched off make no call at all', async ($, on) => {
  const w = world(on)
  w.env.PLUGIN_SETUP_TEST_FUNCTIONS = ''
  await fire($)
  expect(w.logs).toEqual(['shims: off', 'rules: off'])
  expect(w.runs).toEqual([])
})

test('the shims alone: no rule is looked at, and a stop before the lock is said by the shims', async ($, on) => {
  const w = world(on)
  w.env.PLUGIN_SETUP_TEST_FUNCTIONS = 'shims'
  await fire($)
  expect(kinds(w)).toEqual(['probe', 'take', 'folders', 'replace', 'replace', 'free'])
  expect(w.logs).toEqual(['shims: updated', `detail: tool shims in ${BIN}: written prrdgrep, trddgrep`, 'rules: off'])
  w.runs = []
  w.logs = []
  w.holder = 'c'.repeat(32)
  await fire($)
  expect(w.logs).toEqual(['shims: busy', `detail: lock: another session holds ${LOCK} (pid 555); skipped this session`, 'rules: off'])
})

test('the rules alone: the shim folders are not looked at, and a stop before the lock is said by the rules', async ($, on) => {
  const w = world(on)
  w.env.PLUGIN_SETUP_TEST_FUNCTIONS = 'rules'
  await fire($)
  expect(kinds(w)).toEqual(['probe', 'take', 'replace', 'replace', 'free'])
  expect(w.logs.slice(0, 2)).toEqual(['shims: off', 'rules: updated'])
  w.nodes = new Map()
  w.runs = []
  w.logs = []
  await fire($)
  expect(w.logs).toEqual(['shims: off', 'rules: skip', `${PLUGIN} setup: no Node 18 or newer was found, so no rule, reference or tool shim was installed or updated`])
})

test('a folder where a rule goes is an error, and nothing is written through it', async ($, on) => {
  const w = world(on)
  w.files.set(`${RULE}/inside.md`, 'x')
  await fire($)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`, REF])
  expect(w.logs).toContain('rules: failed')
  expect(w.logs).toContain(`${PLUGIN} setup: error on ${RULE}: not a regular file`)
})

test('a reference the host refuses to look at is an error, so the rules after it are not installed', async ($, on) => {
  const w = world(on)
  w.refuse.add(REF)
  await fire($)
  expect(w.runs.filter((r) => r.kind === 'replace').map((r) => r.args[2])).toEqual([`${BIN}/prrdgrep`, `${BIN}/trddgrep`])
  expect(w.logs.slice(2, 5)).toEqual([
    'rules: failed',
    `${PLUGIN} setup: error on ${REF}: ${PLUGIN}: $.fs.stat: EACCES: permission denied`,
    `${PLUGIN} setup: a file of an earlier group failed to install, so the groups after it were not installed or updated this session`,
  ])
})
