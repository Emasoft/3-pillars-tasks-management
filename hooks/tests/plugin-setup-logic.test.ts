// Unit tests of the plugin-setup decisions (hooks/plugin-setup/logic.ts, TRDD-P0F9IGRW increments 5a and 5b). No kit
// stubs and no mocks: every input is a value of the kind the wiring will pass, and every expected value is written out
// as a literal, never built from a constant of the module, so a changed text or rule turns these red.
// cspell:ignore riscv binx
import { describe, expect, test } from 'claude-code/testing'

import {
  BUNDLES_STOPPED,
  FILES_STOPPED,
  RULES_LOCK,
  RULES_NOTICES,
  absolutePath,
  baseOf,
  bundlesDecision,
  bundlesFor,
  bundlesLine,
  chooseNode,
  cmpSemver,
  decideRule,
  decideShim,
  decideStale,
  depsDecision,
  depsLockLostLine,
  depsLostText,
  filesOutcome,
  filesStopLine,
  freshRefusals,
  installOutcome,
  isHeldBack,
  isMissing,
  lockGiveUpLine,
  lockLostLine,
  lockWaitMs,
  lookLine,
  manifestDepNames,
  manifestStamp,
  namedDataDirs,
  noDataLine,
  nodeCandidates,
  noticesSeen,
  noticesText,
  npmCliBeside,
  nvmNewestFirst,
  nvmRoot,
  parseConfig,
  parseProbe,
  parseRuleMarker,
  parseSemver,
  parseShim,
  pathDecision,
  pathDirs,
  pathWith,
  platformOf,
  posixCksum,
  recordReadLine,
  recordWriteLine,
  refusalKey,
  renderRule,
  ruleFiles,
  ruleTargets,
  rulesReport,
  shellArg,
  shimDir,
  shimReport,
  shimText,
  shimTools,
  shownDataDir,
  stampValue,
  stepArgv,
  tokenValues,
  utf8,
  versionLine,
  type BundleState,
  type FileResult,
  type ProbedNode,
  type Semver,
  type SetupConfig,
} from '../plugin-setup/logic'

// This plugin's setup.config.json, written out. tests/plugin-setup-config.test.mjs checks the real file against the
// plugin's own facts; these tests check the decisions on a copy of it.
const RAW = {
  schema: 2,
  plugin: '3-pillars-tasks-management',
  bundles: { '*': ['bin/lib/card-graph.mjs', 'bin/lib/prrdgrep.mjs', 'bin/lib/specgrep.mjs', 'bin/lib/trddgrep.mjs'] },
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
  rules: {
    groups: [
      { from: 'rules/references', base: 'data', to: 'rules-reference', shared: false },
      { from: 'rules', base: 'config', to: 'rules', shared: true },
    ],
    tokens: { '3P_DATA_DIR': 'dataDir', '3P_BIN_DIR': 'binDir' },
  },
  shims: { from: 'bin', dir: 'bin' },
}

/** A copy of RAW with some top-level fields replaced (or removed with undefined). */
function rawWith(over: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...structuredClone(RAW), ...over }
  for (const [k, v] of Object.entries(over)) if (v === undefined) delete out[k]
  return out
}

function configOf(raw: unknown): SetupConfig {
  const parsed = parseConfig(raw)
  if (!parsed.ok) throw new Error(`the test config does not parse: ${parsed.errors.join('; ')}`)
  return parsed.config
}

const CONFIG = configOf(RAW)
const ALL = ['bin/lib/card-graph.mjs', 'bin/lib/prrdgrep.mjs', 'bin/lib/specgrep.mjs', 'bin/lib/trddgrep.mjs']
const MAC = { os: 'darwin', arch: 'arm64' }
const CHECK = 'node_modules/better-sqlite3/build/Release/better_sqlite3.node'
const V010: Semver = [0, 1, 0, null]
const errorsOf = (raw: unknown): string[] => {
  const parsed = parseConfig(raw)
  return parsed.ok ? [] : parsed.errors
}
/** The state of each named bundle, as the wiring hands it to bundlesDecision; a declared bundle not named counts as missing. */
const states = (entries: Record<string, BundleState>): Map<string, BundleState> => new Map(Object.entries(entries))

describe('parseConfig', () => {
  test('the config parses into the same values when dataDirEnv is omitted', () => {
    expect(parseConfig(RAW)).toEqual({ ok: true, config: RAW })
  })
  test('a value that is no object is refused', () => {
    expect(parseConfig(null)).toEqual({ ok: false, errors: ['the config is not a JSON object'] })
    expect(parseConfig([])).toEqual({ ok: false, errors: ['the config is not a JSON object'] })
  })
  test('an unknown key and a missing key are both listed, with what follows from them', () => {
    expect(errorsOf(rawWith({ tools: [], rebuildSkill: undefined }))).toEqual([
      'the config has an unknown key "tools"',
      'the config.rebuildSkill is missing',
      'rebuildSkill must be a kebab-case skill name, or null when the plugin has no skill that rebuilds its bundles',
    ])
  })
  // WHY (TRDD-0IKZJBOO): schema 1 had build, which a session start no longer runs. A copy of the config made for schema 1
  // is refused as a whole, so its build is never read as if it still ran, and a config of schema 2 may not carry one.
  test('a config made for schema 1, with its build, is refused, and so is a build in a config of schema 2', () => {
    expect(errorsOf(rawWith({ schema: 1, build: { script: 'scripts/build_tools.py', args: [] }, rebuildSkill: undefined }))).toEqual([
      'the config has an unknown key "build"',
      'the config.rebuildSkill is missing',
      'the config schema must be 2',
      'rebuildSkill must be a kebab-case skill name, or null when the plugin has no skill that rebuilds its bundles',
    ])
    expect(errorsOf(rawWith({ build: { script: 'scripts/build_tools.py', args: [] } }))).toEqual(['the config has an unknown key "build"'])
  })
  test('the rebuild skill is a kebab-case name, or null for a plugin with no such skill', () => {
    for (const bad of ['', 'Rebuild', 'a--b', 'a-', '/x', 'x:y', 3, true, ['rebuild-binaries']])
      expect(errorsOf(rawWith({ rebuildSkill: bad }))).toEqual(['rebuildSkill must be a kebab-case skill name, or null when the plugin has no skill that rebuilds its bundles'])
    const parsed = parseConfig(rawWith({ rebuildSkill: null }))
    expect(parsed.ok && parsed.config.rebuildSkill).toBe(null)
  })
  test('the schema must be 2 and the plugin name kebab-case', () => {
    expect(errorsOf(rawWith({ schema: 3, plugin: 'My Plugin' }))).toEqual(['the config schema must be 2', 'plugin must be a kebab-case plugin name'])
    for (const bad of ['-a', 'a-', 'a--b', 'A-b', 'a_b', ''])
      expect(errorsOf(rawWith({ plugin: bad }))).toEqual(['plugin must be a kebab-case plugin name'])
    for (const good of ['a', '3-pillars-tasks-management', 'a1-b2'])
      expect(errorsOf(rawWith({ plugin: good }))).toEqual([])
  })
  test('a bundle path must be relative, written with /, with no empty, . or .. segment', () => {
    for (const bad of ['/abs/x.mjs', 'a/../b.mjs', 'a\\b.mjs', 'C:/x.mjs', 'a//b.mjs', './a.mjs', '.', ''])
      expect(errorsOf(rawWith({ bundles: { '*': [bad] } }))).toEqual(['bundles.* must be a non-empty list of relative paths'])
  })
  test('a platform key outside *, darwin, linux and win32 with x64 or arm64 is refused', () => {
    expect(errorsOf(rawWith({ bundles: { macos: ['b/x'] } }))).toEqual([
      'bundles has an unknown platform key "macos" (use *, an os or <os>-<arch>: darwin, linux, win32; x64, arm64)',
    ])
    expect(errorsOf(rawWith({ bundles: {} }))).toEqual(['bundles must be an object with at least one platform key'])
  })
  test('deps null is a plugin with no extra dependencies', () => {
    const parsed = parseConfig(rawWith({ deps: null }))
    expect(parsed.ok && parsed.config.deps).toBe(null)
  })
  test('a Node range with min above max, a step with no words and a cwd of .., a package named twice', () => {
    const deps = structuredClone(RAW.deps)
    deps.node = { min: 27, max: 22 }
    deps.steps = [{ argv: [], cwd: '..' }]
    deps.packages = [deps.packages[0]!, deps.packages[0]!]
    expect(errorsOf(rawWith({ deps }))).toEqual([
      'deps.packages names a package twice',
      'deps.steps[0].argv must be a non-empty list of words',
      'deps.steps[0].cwd must be "." or a relative path',
      'deps.node must hold whole majors with min <= max',
    ])
  })
  test('a stamp name that is a path and a lock wait of zero are refused', () => {
    const deps = structuredClone(RAW.deps)
    deps.abiStamp = 'a/b'
    deps.lock.waitMs = 0
    expect(errorsOf(rawWith({ deps }))).toEqual([
      'deps.abiStamp must be a file name',
      'deps.lock.staleMs and deps.lock.waitMs must be whole milliseconds from 1 to one day',
    ])
  })
  test('two groups into one folder, and a rule folder at the shim folder of DATA, are refused', () => {
    const group = { from: 'rules', base: 'data', to: 'bin', shared: false }
    expect(errorsOf(rawWith({ rules: { groups: [group, group], tokens: {} } }))).toEqual([
      'rules.groups copies two groups into one folder',
      'the config puts two things at DATA/bin',
    ])
  })
  test('explicit dataDirEnv values must be valid environment variable names', () => {
    for (const dataDirEnv of [undefined, null, 3, '', 'not_a_name', 'NOT-A-NAME']) {
      expect(errorsOf(rawWith({ shims: { ...RAW.shims, dataDirEnv } }))).toEqual([
        'shims.dataDirEnv must be an environment variable name',
      ])
    }
  })
  test('a token with a lower-case name or an unknown value, and a shim variable that is no variable name', () => {
    expect(errorsOf(rawWith({ rules: { groups: [], tokens: { dir: 'dataDir', BIN: 'path' } }, shims: { from: 'bin', dir: 'bin', dataDirEnv: 'threep' } }))).toEqual([
      'rules.tokens has a name that is not A-Z, 0-9 and _: "dir"',
      'rules.tokens.BIN must be "dataDir" or "binDir"',
      'shims.dataDirEnv must be an environment variable name',
    ])
  })
})

describe('bundles', () => {
  test('platformOf maps the names of $.session.machine() to the config keys', () => {
    expect(platformOf('Darwin', 'arm64')).toEqual({ os: 'darwin', arch: 'arm64' })
    expect(platformOf('Linux', 'aarch64')).toEqual({ os: 'linux', arch: 'arm64' })
    expect(platformOf('Linux', 'x86_64')).toEqual({ os: 'linux', arch: 'x64' })
    expect(platformOf('Windows_NT', 'AMD64')).toEqual({ os: 'win32', arch: 'x64' })
    expect(platformOf('Linux', 'riscv64')).toEqual({ os: 'linux', arch: 'riscv64' })
    expect(platformOf('FreeBSD', 'amd64')).toBe(null)
  })
  test('a platform needs the union of *, its os and its os-arch, sorted; no matching key is null', () => {
    const config = configOf(rawWith({ bundles: { '*': ['b/common'], darwin: ['b/mac'], 'darwin-arm64': ['b/mac-arm', 'b/common'] } }))
    expect(bundlesFor(config, MAC)).toEqual(['b/common', 'b/mac', 'b/mac-arm'])
    expect(bundlesFor(config, { os: 'linux', arch: 'x64' })).toEqual(['b/common'])
    expect(bundlesFor(configOf(rawWith({ bundles: { 'win32-x64': ['b/w.exe'] } })), { os: 'linux', arch: 'x64' })).toBe(null)
  })
  test('switched off: nothing is checked, even with every bundle missing', () => {
    expect(bundlesDecision({ config: CONFIG, enabled: false, platform: MAC, states: new Map() })).toEqual({ kind: 'off' })
  })
  test('an unknown system and a platform with no key check nothing and say why', () => {
    expect(bundlesDecision({ config: CONFIG, enabled: true, platform: null, states: new Map() })).toEqual({
      kind: 'unsupported',
      line: '3-pillars-tasks-management setup: this system is not darwin, linux or win32, so no bundle was checked',
    })
    const config = configOf(rawWith({ bundles: { 'linux-x64': ['b/tool'] } }))
    expect(bundlesDecision({ config, enabled: true, platform: MAC, states: new Map() })).toEqual({
      kind: 'unsupported',
      line: '3-pillars-tasks-management setup: the setup config declares no bundle for darwin-arm64, so none was checked',
    })
  })
  test('every bundle present: no line', () => {
    const all = states({ 'bin/lib/card-graph.mjs': 'present', 'bin/lib/prrdgrep.mjs': 'present', 'bin/lib/specgrep.mjs': 'present', 'bin/lib/trddgrep.mjs': 'present' })
    expect(bundlesDecision({ config: CONFIG, enabled: true, platform: MAC, states: all })).toEqual({ kind: 'none', bundles: ALL })
  })
  // WHY toEqual on the whole decision (TRDD-0IKZJBOO): users never compile, so a missing bundle gives a line and no
  // command; toEqual fails on a key it does not list, so a command added back to the decision turns this red.
  test('a missing bundle and an empty one are each named, with the uninstall that keeps the data, the install in the same scope and the rebuild skill; a present file that is no declared bundle stands in for nothing', () => {
    const s = states({ 'bin/lib/card-graph.mjs': 'present', 'bin/lib/prrdgrep.mjs': 'present', 'bin/lib/specgrep.mjs': 'empty', 'bin/lib/other.mjs': 'present' })
    expect(bundlesDecision({ config: CONFIG, enabled: true, platform: MAC, states: s })).toEqual({
      kind: 'missing',
      missing: ['bin/lib/specgrep.mjs', 'bin/lib/trddgrep.mjs'],
      line:
        '3-pillars-tasks-management setup: bin/lib/specgrep.mjs is empty and bin/lib/trddgrep.mjs is missing, so the tools that need them cannot run. ' +
        'To get them back, uninstall the plugin with `claude plugin uninstall 3-pillars-tasks-management --scope <scope> --keep-data` (--keep-data keeps its data folder), ' +
        'then install it again with `claude plugin install 3-pillars-tasks-management --scope <scope>`, where <scope> is the scope it is installed in: user, project or local ' +
        '(`claude plugin list` shows it). An update brings nothing back at the same version. ' +
        'Somebody who changed the source rebuilds them with /3-pillars-tasks-management:rebuild-binaries.',
    })
  })
  test('one bundle that is not a file is named as such, as it and not them; a config with no rebuild skill leaves that part out', () => {
    const config = configOf(rawWith({ rebuildSkill: null }))
    const s = states({ 'bin/lib/card-graph.mjs': 'present', 'bin/lib/prrdgrep.mjs': 'present', 'bin/lib/specgrep.mjs': 'present', 'bin/lib/trddgrep.mjs': 'not a file' })
    expect(bundlesDecision({ config, enabled: true, platform: MAC, states: s })).toEqual({
      kind: 'missing',
      missing: ['bin/lib/trddgrep.mjs'],
      line:
        '3-pillars-tasks-management setup: bin/lib/trddgrep.mjs is not a file, so the tools that need it cannot run. ' +
        'To get it back, uninstall the plugin with `claude plugin uninstall 3-pillars-tasks-management --scope <scope> --keep-data` (--keep-data keeps its data folder), ' +
        'then install it again with `claude plugin install 3-pillars-tasks-management --scope <scope>`, where <scope> is the scope it is installed in: user, project or local ' +
        '(`claude plugin list` shows it). An update brings nothing back at the same version.',
    })
  })
  test('three bundles are listed with commas and a last and', () => {
    expect(bundlesLine(CONFIG, [{ rel: 'b/a', state: 'missing' }, { rel: 'b/b', state: 'empty' }, { rel: 'b/c', state: 'missing' }])).toBe(
      '3-pillars-tasks-management setup: b/a is missing, b/b is empty and b/c is missing, so the tools that need them cannot run. ' +
        'To get them back, uninstall the plugin with `claude plugin uninstall 3-pillars-tasks-management --scope <scope> --keep-data` (--keep-data keeps its data folder), ' +
        'then install it again with `claude plugin install 3-pillars-tasks-management --scope <scope>`, where <scope> is the scope it is installed in: user, project or local ' +
        '(`claude plugin list` shows it). An update brings nothing back at the same version. ' +
        'Somebody who changed the source rebuilds them with /3-pillars-tasks-management:rebuild-binaries.',
    )
  })
})

const n26: ProbedNode = { path: '/n/26/bin/node', major: 26, abi: '147' }
const n22: ProbedNode = { path: '/n/22/bin/node', major: 22, abi: '127' }
const RANGE = { min: 22, max: 26 }

describe('chooseNode', () => {
  test('the Node whose ABI is the stamped one wins over the first in range, in either order', () => {
    expect(chooseNode([n26, n22], '127', RANGE)).toEqual(n22)
    expect(chooseNode([n22, n26], '147', RANGE)).toEqual(n26)
  })
  test('no stamp, or no Node of the stamped ABI: the first in range', () => {
    expect(chooseNode([n26, n22], '999', RANGE)).toEqual(n26)
    expect(chooseNode([n26, n22], null, RANGE)).toEqual(n26)
  })
  test('a Node out of range is never chosen, even with the stamped ABI', () => {
    const n20 = { path: '/n/20/bin/node', major: 20, abi: '115' }
    const n27 = { path: '/n/27/bin/node', major: 27, abi: '150' }
    expect(chooseNode([n20, n27, n22], '115', RANGE)).toEqual(n22)
    expect(chooseNode([n20, n27], null, RANGE)).toBe(null)
  })
})

describe('stamps', () => {
  test('posixCksum prints what cksum prints for the same bytes on its standard input', () => {
    expect(posixCksum(utf8(''))).toBe('4294967295 0')
    expect(posixCksum(utf8('a'))).toBe('1220704766 1')
    expect(posixCksum(utf8('123456789'))).toBe('930766865 9')
    expect(posixCksum(utf8('x'.repeat(300)))).toBe('3786917833 300')
    expect(posixCksum(utf8('x'.repeat(70000)))).toBe('4215398528 70000')
  })
  test('the manifest stamp is the cksum of the manifests one after the other', () => {
    expect(manifestStamp([utf8('1234'), utf8('56789')])).toBe('930766865 9')
  })
  test('a stamp file is read as $(cat file) reads it', () => {
    expect(stampValue('147\n')).toBe('147')
    expect(stampValue('147\n\n')).toBe('147')
    expect(stampValue('a\nb\n')).toBe('a\nb')
    expect(stampValue(null)).toBe(null)
  })
})

const STAMP = '930766865 9'
function depsInput(over: Partial<Parameters<typeof depsDecision>[0]> = {}): Parameters<typeof depsDecision>[0] {
  return {
    config: CONFIG,
    enabled: true,
    os: 'darwin',
    root: '/r',
    data: '/h/d',
    manifestDeps: ['better-sqlite3'],
    node: n26,
    npm: true,
    stamps: { abi: '147\n', lock: `${STAMP}\n` },
    lockStamp: STAMP,
    present: new Set([CHECK]),
    ...over,
  }
}

describe('depsDecision', () => {
  test('switched off, and a plugin with no extra dependencies', () => {
    expect(depsDecision(depsInput({ enabled: false, node: null }))).toEqual({ kind: 'off' })
    expect(depsDecision(depsInput({ config: configOf(rawWith({ deps: null })) }))).toEqual({ kind: 'none', why: 'no extra dependencies are declared' })
  })
  test('no data dir: nothing is installed at a guessed path', () => {
    expect(depsDecision(depsInput({ data: null }))).toEqual({
      kind: 'skip',
      line: '3-pillars-tasks-management setup: the plugin data dir is not known, so the extra dependencies were not installed',
    })
  })
  test('a manifest that lists a package the config does not declare, or lacks one it declares, installs nothing', () => {
    expect(depsDecision(depsInput({ manifestDeps: ['better-sqlite3', 'left-pad'] }))).toEqual({
      kind: 'refused',
      line: '3-pillars-tasks-management setup: package.json lists left-pad, which the setup config does not declare; nothing was installed',
    })
    expect(depsDecision(depsInput({ manifestDeps: [] }))).toEqual({
      kind: 'refused',
      line: '3-pillars-tasks-management setup: the setup config declares better-sqlite3, which package.json does not list; nothing was installed',
    })
    expect(depsDecision(depsInput({ manifestDeps: null }))).toEqual({
      kind: 'refused',
      line: '3-pillars-tasks-management setup: the dependencies of package.json could not be read, so nothing was installed',
    })
  })
  test('no Node in range: skipped, with the range', () => {
    expect(depsDecision(depsInput({ node: null }))).toEqual({
      kind: 'skip',
      line: '3-pillars-tasks-management setup: no Node 22-26 was found, so the extra dependencies were not installed',
    })
  })
  test('module there, ABI and manifests stamped as now: nothing to do, even with no npm', () => {
    expect(depsDecision(depsInput())).toEqual({ kind: 'none', why: 'the extra dependencies are up to date' })
    expect(depsDecision(depsInput({ npm: false }))).toEqual({ kind: 'none', why: 'the extra dependencies are up to date' })
  })
  test('a Node of another ABI: an install for that Node, with the copies, the steps, the lock and the stamps', () => {
    expect(depsDecision(depsInput({ node: n22 }))).toEqual({
      kind: 'install',
      reasons: ['Node ABI 147 -> 127'],
      node: n22,
      pathFirst: '/n/22/bin',
      copy: [
        { from: '/r/package.json', to: '/h/d/package.json' },
        { from: '/r/package-lock.json', to: '/h/d/package-lock.json' },
      ],
      steps: [
        { argv: ['npm', 'ci', '--omit=dev', '--silent'], cwd: '/h/d' },
        { argv: ['npm', 'run', 'install', '--silent'], cwd: '/h/d/node_modules/better-sqlite3' },
      ],
      lockDir: '/h/d/.install.lock',
      stamps: [
        { file: '/h/d/.node-abi', text: '127\n' },
        { file: '/h/d/.src-version', text: '930766865 9\n' },
      ],
    })
  })
  test('changed manifests, and a first install with no stamp and no module, name every reason', () => {
    const changed = depsDecision(depsInput({ lockStamp: '1 2' }))
    expect(changed.kind === 'install' && changed.reasons).toEqual(['the manifests changed'])
    const first = depsDecision(depsInput({ stamps: { abi: null, lock: null }, present: new Set() }))
    expect(first.kind === 'install' && first.reasons).toEqual(['better-sqlite3 is not installed', 'no Node ABI stamp (now 147)', 'no manifest stamp'])
  })
  test('an install that is due with no npm is skipped, with its reasons', () => {
    expect(depsDecision(depsInput({ npm: false, present: new Set() }))).toEqual({
      kind: 'skip',
      line: '3-pillars-tasks-management setup: npm was not found, so the extra dependencies were not installed (better-sqlite3 is not installed)',
    })
  })
  test('a PATH that now lists another Node first installs nothing while the stamped Node is still there', () => {
    const node = chooseNode([n22, n26], stampValue('147\n'), RANGE)
    expect(depsDecision(depsInput({ node }))).toEqual({ kind: 'none', why: 'the extra dependencies are up to date' })
  })
})

describe('the install lock and the end of an install', () => {
  test('the line of a session whose install lock another session broke and holds, and the text its step runner exits with', () => {
    expect(depsLockLostLine(CONFIG, '/h/d/.install.lock')).toBe(
      '3-pillars-tasks-management setup: the install lock /h/d/.install.lock no longer held the token of this session, so the extra dependencies were left to the session that holds it',
    )
    expect(depsLostText('/h/d/.install.lock')).toBe('the install lock /h/d/.install.lock no longer holds the token of this session')
  })
  test('the line of a session that gave up waiting: the whole wait, and the shorter wait of a session that is not interactive', () => {
    expect(lockGiveUpLine(CONFIG, '/h/d/.install.lock', 60000)).toBe(
      '3-pillars-tasks-management setup: another install holds /h/d/.install.lock for over 60 s; the extra dependencies were not installed this session',
    )
    expect(lockGiveUpLine(CONFIG, '/h/d/.install.lock', 5000)).toBe(
      '3-pillars-tasks-management setup: another install holds /h/d/.install.lock for over 5 s, the longest a session that is not interactive waits for it; the extra dependencies were not installed this session',
    )
  })
  // WHY (TRDD-NE28T28O): a session that is not interactive waits inside its session.start hook, whose 10 s budget counts
  // the sleeps between the polls, so its wait is held to 5 s; an interactive one waits from a timer, where no budget cut 60 s.
  test('lockWaitMs: the whole deps.lock.waitMs when interactive, at most 5 s when not, and a shorter wait as it is', () => {
    expect(lockWaitMs(60000, true)).toBe(60000)
    expect(lockWaitMs(60000, false)).toBe(5000)
    expect(lockWaitMs(5000, false)).toBe(5000)
    expect(lockWaitMs(3000, false)).toBe(3000)
  })
  test('installOutcome stamps only when every step exited 0 and every check file is there', () => {
    const decision = depsDecision(depsInput({ node: n22 }))
    if (decision.kind !== 'install') throw new Error(`expected an install, got ${decision.kind}`)
    expect(installOutcome(CONFIG, decision, null, new Set([CHECK]))).toEqual({
      ok: true,
      stamps: [
        { file: '/h/d/.node-abi', text: '127\n' },
        { file: '/h/d/.src-version', text: '930766865 9\n' },
      ],
    })
    expect(installOutcome(CONFIG, decision, { step: 0, exit: 1 }, new Set([CHECK]))).toEqual({
      ok: false,
      line: '3-pillars-tasks-management setup: `npm ci --omit=dev --silent` exited 1; better-sqlite3 not installed, and the next session tries again',
    })
    expect(installOutcome(CONFIG, decision, { step: 1, exit: null }, new Set([CHECK]))).toEqual({
      ok: false,
      line: '3-pillars-tasks-management setup: `npm run install --silent` did not finish; better-sqlite3 not installed, and the next session tries again',
    })
    expect(installOutcome(CONFIG, decision, null, new Set())).toEqual({
      ok: false,
      line: '3-pillars-tasks-management setup: the install exited 0 but node_modules/better-sqlite3/build/Release/better_sqlite3.node is missing; nothing was stamped, and the next session tries again',
    })
  })
})

describe('versions and the data dir', () => {
  test('parseSemver reads the whole string', () => {
    expect(parseSemver('1.2.3')).toEqual([1, 2, 3, null])
    expect(parseSemver('v1.2.3-beta.1+b5')).toEqual([1, 2, 3, ['beta', '1']])
    expect(parseSemver('3.9.0.1')).toBe(null)
    expect(parseSemver('3.9')).toBe(null)
    expect(parseSemver('')).toBe(null)
  })
  test('cmpSemver orders numbers as numbers and a prerelease below its release', () => {
    const v = (s: string): Semver => {
      const p = parseSemver(s)
      if (p === null) throw new Error(s)
      return p
    }
    expect(cmpSemver(v('3.10.0'), v('3.9.0'))).toBe(1)
    expect(cmpSemver(v('1.0.0-beta'), v('1.0.0'))).toBe(-1)
    expect(cmpSemver(v('1.0.0-alpha.1'), v('1.0.0-alpha.beta'))).toBe(-1)
    expect(cmpSemver(v('1.0.0-2'), v('1.0.0-10'))).toBe(-1)
    expect(cmpSemver(v('1.0.0-alpha'), v('1.0.0-alpha.1'))).toBe(-1)
    expect(cmpSemver(v('1.0.0+a'), v('1.0.0+b'))).toBe(0)
  })
  test('a version that is not semver, and a data dir that is not known, write nothing and say so', () => {
    expect(versionLine(CONFIG, '0.1')).toBe('3-pillars-tasks-management setup: plugin.json version 0.1 is not semver, so no rule, reference or shim was installed or updated')
    expect(versionLine(CONFIG, '0.1.0')).toBe(null)
    expect(noDataLine(CONFIG)).toBe(
      '3-pillars-tasks-management setup: the plugin data dir is not known, so no rule, reference or tool shim was installed or updated (a guessed path is never written)',
    )
  })
})

describe('rules', () => {
  test('shownDataDir: ~/ under the home folder on POSIX, as it is elsewhere and on win32', () => {
    expect(shownDataDir('darwin', '/h/d', '/h')).toBe('~/d')
    expect(shownDataDir('darwin', '/hx/d', '/h')).toBe('/hx/d')
    expect(shownDataDir('darwin', '/h', '/h')).toBe('/h')
    expect(shownDataDir('linux', '/x', '/')).toBe('~/x')
    expect(shownDataDir('win32', 'C:\\h\\d', 'C:\\h')).toBe('C:\\h\\d')
  })
  test('shellArg keeps a safe path and single-quotes any other', () => {
    expect(shellArg('/h/d/bin')).toBe('/h/d/bin')
    expect(shellArg('/h/a b/bin')).toBe("'/h/a b/bin'")
    expect(shellArg("/h/it's")).toBe("'/h/it'\\''s'")
  })
  test('the tokens and the folders of this plugin', () => {
    expect(tokenValues(CONFIG, 'darwin', '/h/d', '/h')).toEqual({ '3P_DATA_DIR': '~/d', '3P_BIN_DIR': '/h/d/bin' })
    expect(ruleTargets(CONFIG, 'darwin', { root: '/r', data: '/h/d', configDir: '/h/.claude' })).toEqual([
      { from: '/r/rules/references', dest: '/h/d/rules-reference', shared: false },
      { from: '/r/rules', dest: '/h/.claude/rules', shared: true },
    ])
    expect(ruleFiles(['b.md', 'a.md', 'x.txt', 'c.md.bak'])).toEqual(['a.md', 'b.md'])
  })
  test('renderRule drops the BOM, fills the tokens and puts the marker with the body sha256 first', async () => {
    const tokens = { '3P_DATA_DIR': '~/d', '3P_BIN_DIR': '/h/d/bin' }
    const r = await renderRule(CONFIG, '\uFEFFsee {{3P_DATA_DIR}}/rules-reference/x.md and run {{3P_BIN_DIR}}/trddgrep\n', '0.1.0', tokens)
    expect(r).toEqual({
      ok: true,
      bytes: utf8(
        '<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 sha256=4706d59fe2d836c3f28ab43ab61c0ea80dfd38c6c54206368251ce4e3da29ea5 -->\n' +
          'see ~/d/rules-reference/x.md and run /h/d/bin/trddgrep\n',
      ),
    })
    expect(await renderRule(CONFIG, 'a {{OTHER}} b', '0.1.0', tokens)).toEqual({ ok: false, why: 'an unsubstituted {{ token is left in the shipped text' })
  })
  test("parseRuleMarker reads this plugin's marker only, also before a CR, and with no sha256", () => {
    const own = parseRuleMarker(CONFIG, utf8('<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 sha256=' + 'a'.repeat(64) + ' -->\r\nbody\n'))
    expect(own).toEqual({ version: '0.1.0', hash: 'a'.repeat(64), body: utf8('body\n') })
    expect(parseRuleMarker(CONFIG, utf8('<!-- 3-pillars-tasks-management:installed-rule version=0.0.1 -->'))).toEqual({ version: '0.0.1', hash: null, body: new Uint8Array(0) })
    expect(parseRuleMarker(CONFIG, utf8('<!-- other-plugin:installed-rule version=0.1.0 -->\nbody\n'))).toBe(null)
    expect(parseRuleMarker(CONFIG, utf8('# A rule\n'))).toBe(null)
  })
  test('namedDataDirs: the folders a copy names before rules-reference/', () => {
    expect(namedDataDirs(CONFIG, 'see ~/d/rules-reference/x.md and `/o/e/rules-reference/y.md`, again ~/d/rules-reference/z.md')).toEqual(['~/d', '/o/e'])
  })
  const BODY_SHA = '9e2ec912af5dff2a72300863864fc4da04e81999339d9fac5c7590ba8a3f4e11'
  const copyOf = (version: string, body: string, sha: string | null = BODY_SHA): Uint8Array =>
    utf8(`<!-- 3-pillars-tasks-management:installed-rule version=${version}${sha === null ? '' : ` sha256=${sha}`} -->\n${body}`)
  const WANT = copyOf('0.1.0', 'new\n', 'b'.repeat(64))
  const rule = (cur: Uint8Array | null, over: Partial<Parameters<typeof decideRule>[0]> = {}) =>
    decideRule({ config: CONFIG, want: WANT, cur, shared: false, semver: V010, dataNorm: '/h/d', named: [], ...over })
  test('decideRule: none there, the same bytes, and a file without the marker', async () => {
    expect(await rule(null)).toEqual({ action: 'write', backup: false })
    expect(await rule(WANT)).toEqual({ action: 'unchanged' })
    expect(await rule(utf8('same-named\n'))).toEqual({
      action: 'refused',
      why: 'same-named file without a 3-pillars-tasks-management marker, left untouched',
      sha: '176712872b814f52a9c051f4dbe588116afda22698ccff53086f11c38d141747',
    })
  })
  test('decideRule: an untouched copy is replaced, an edited one or one with no sha256 is backed up first', async () => {
    expect(await rule(copyOf('0.0.9', 'body\n'))).toEqual({ action: 'write', backup: false })
    expect(await rule(copyOf('0.0.9', 'body edited\n'))).toEqual({ action: 'write', backup: true })
    expect(await rule(copyOf('0.0.9', 'body\n', null))).toEqual({ action: 'write', backup: true })
  })
  test('decideRule, shared: a copy not older that names another existing DATA dir is left; ours, a gone one, none, or an older copy is written', async () => {
    const newer = copyOf('0.2.0', 'body\n')
    expect(await rule(newer, { shared: true, named: [{ path: '/o/e', exists: true }] })).toEqual({ action: 'left', why: 'version 0.2.0 names another existing DATA dir' })
    expect(await rule(copyOf('0.1.0', 'body\n'), { shared: true, named: [{ path: '/o/e', exists: true }] })).toEqual({ action: 'left', why: 'version 0.1.0 names another existing DATA dir' })
    expect(await rule(newer, { shared: true, named: [{ path: '/h/d', exists: true }] })).toEqual({ action: 'write', backup: false })
    expect(await rule(newer, { shared: true, named: [{ path: '/o/e', exists: false }] })).toEqual({ action: 'write', backup: false })
    expect(await rule(newer, { shared: true, named: [] })).toEqual({ action: 'write', backup: false })
    expect(await rule(copyOf('0.0.9', 'body\n'), { shared: true, named: [{ path: '/o/e', exists: true }] })).toEqual({ action: 'write', backup: false })
    expect(await rule(newer, { shared: false, named: [{ path: '/o/e', exists: true }] })).toEqual({ action: 'write', backup: false })
  })
  test('a refusal is shown once per file and bytes', () => {
    expect(freshRefusals(['/c/a.md:1', '/c/b.md:2'], ['/c/a.md:1'])).toEqual(['/c/b.md:2'])
  })
})

describe('shims', () => {
  const TEXT = [
    '#!/usr/bin/env bash',
    '# 3-pillars-tasks-management:data-bin-shim version=0.1.0',
    '# baked-root="/r"',
    '# Frozen path to the trddgrep launcher of 3-pillars-tasks-management, rewritten by the plugin-setup mod at session start; do not edit.',
    "launcher='/r/bin/trddgrep'",
    'if [ ! -f "$launcher" ] || [ ! -x "$launcher" ]; then',
    "  printf '%s\\n' \"3-pillars-tasks-management: $launcher is missing (the plugin was updated or removed); start a new Claude Code session to refresh this shim\" >&2",
    '  exit 2',
    'fi',
    'exec "$launcher" "$@"',
    '',
  ].join('\n')
  test('shimText with no dataDirEnv is the frozen launcher path with no DATA export', () => {
    expect(shimText(CONFIG, 'darwin', { root: '/r', name: 'trddgrep', version: '0.1.0', data: '/h/d' })).toBe(TEXT)
  })
  test('shimText preserves an explicit DATA export and quotes its path for bash', () => {
    const shims = { ...RAW.shims, dataDirEnv: 'EXAMPLE_DATA_DIR' }
    const config = configOf(rawWith({ shims }))
    const text = shimText(config, 'darwin', { root: '/r', name: 'trddgrep', version: '0.1.0', data: "/h d's" })
    const lines = TEXT.split('\n')
    lines.splice(5, 0, "export EXAMPLE_DATA_DIR='/h d'\\''s'")
    expect(config.shims).toEqual(shims)
    expect(text).toBe(lines.join('\n'))
  })
  test('shimText quotes a root with a space and a quote for bash, and bakes it as JSON', () => {
    const text = shimText(CONFIG, 'linux', { root: "/r o's", name: 'specgrep', version: '0.1.0', data: '/h/d' })
    expect(text.split('\n').slice(2, 5)).toEqual([
      '# baked-root="/r o\'s"',
      '# Frozen path to the specgrep launcher of 3-pillars-tasks-management, rewritten by the plugin-setup mod at session start; do not edit.',
      "launcher='/r o'\\''s/bin/specgrep'",
    ])
  })
  test("parseShim reads this plugin's marker in the first five lines only", () => {
    expect(parseShim(CONFIG, utf8(TEXT))).toEqual({ version: '0.1.0', root: '/r' })
    expect(parseShim(CONFIG, utf8(TEXT.split('\n').join('\r\n')))).toEqual({ version: '0.1.0', root: '/r' })
    expect(parseShim(CONFIG, utf8('#!/bin/sh\n# 3-pillars-tasks-management:data-bin-shim\n# baked-root=nope\n'))).toEqual({ version: null, root: null })
    expect(parseShim(CONFIG, utf8('#!/bin/sh\n# other-plugin:data-bin-shim version=0.1.0\n'))).toBe(null)
    expect(parseShim(CONFIG, utf8('1\n2\n3\n4\n5\n# 3-pillars-tasks-management:data-bin-shim version=0.1.0\n'))).toBe(null)
  })
  test('shimTools: the executable regular files of bin/, dot files excepted, sorted', () => {
    const entries = [
      { name: 'trddgrep', isFile: true, executable: true },
      { name: 'trddgrep.mjs', isFile: true, executable: false },
      { name: 'lib', isFile: false, executable: true },
      { name: '.hidden', isFile: true, executable: true },
      { name: 'prrdgrep', isFile: true, executable: true },
    ]
    expect(shimTools(entries)).toEqual(['prrdgrep', 'trddgrep'])
  })
  const WANT = utf8(TEXT)
  const shim = (cur: Parameters<typeof decideShim>[0]['cur'], parsed: { version: string | null; root: string | null } | null, rootExists = true) =>
    decideShim({ want: WANT, cur, parsed, rootExists, realRoot: '/r', semver: V010 })
  const other = { kind: 'file' as const, bytes: utf8('old\n'), mode: 0o100755 }
  test('decideShim: none there, not a regular file, no marker, current, and a mode repair', () => {
    expect(shim({ kind: 'missing' }, null)).toEqual({ action: 'write' })
    expect(shim({ kind: 'other' }, null)).toEqual({ action: 'left', why: 'not a regular file' })
    expect(shim(other, null)).toEqual({ action: 'left', why: 'no shim marker' })
    expect(shim({ kind: 'file', bytes: WANT, mode: 0o100755 }, { version: '0.1.0', root: '/r' })).toEqual({ action: 'unchanged' })
    expect(shim({ kind: 'file', bytes: WANT, mode: 0o100644 }, { version: '0.1.0', root: '/r' })).toEqual({ action: 'write' })
  })
  test('decideShim, the downgrade guard: written over only when older, its root gone, or the same version at the same root', () => {
    expect(shim(other, { version: '0.1.0', root: '/r' })).toEqual({ action: 'write' })
    expect(shim(other, { version: '0.0.9', root: '/x' })).toEqual({ action: 'write' })
    expect(shim(other, { version: null, root: '/x' })).toEqual({ action: 'write' })
    expect(shim(other, { version: '0.1.0', root: '/x' }, false)).toEqual({ action: 'write' })
    expect(shim(other, { version: '0.2.0', root: null })).toEqual({ action: 'write' })
    expect(shim(other, { version: '0.1.0', root: '/x' })).toEqual({ action: 'left', why: 'version 0.1.0 at another existing root' })
    expect(shim(other, { version: '0.2.0', root: '/x' })).toEqual({ action: 'left', why: 'version 0.2.0 at another existing root' })
    expect(shim(other, { version: '0.2.0', root: '/r' })).toEqual({ action: 'left', why: 'version 0.2.0 at another existing root' })
  })
  test('decideStale: a marked shim of no tool goes, unless a newer version whose root exists wrote it', () => {
    const stale = (cur: Parameters<typeof decideStale>[0]['cur'], parsed: { version: string | null; root: string | null } | null, rootExists = true) =>
      decideStale({ cur, parsed, rootExists, semver: V010 })
    expect(stale({ kind: 'missing' }, null)).toEqual({ action: 'skip' })
    expect(stale({ kind: 'other' }, null)).toEqual({ action: 'left', why: 'not a regular file' })
    expect(stale(other, null)).toEqual({ action: 'left', why: 'no shim marker' })
    expect(stale(other, { version: '0.2.0', root: '/x' })).toEqual({ action: 'left', why: 'stale here but written by newer version 0.2.0' })
    expect(stale(other, { version: '0.2.0', root: '/x' }, false)).toEqual({ action: 'remove' })
    expect(stale(other, { version: '0.1.0', root: '/r' })).toEqual({ action: 'remove' })
    expect(stale(other, { version: '0.0.9', root: '/x' })).toEqual({ action: 'remove' })
  })
  test("shimDir: none without a data dir, none inside the plugin's own bin/", () => {
    expect(shimDir(CONFIG, 'darwin', '/r', null)).toEqual({
      ok: false,
      line: '3-pillars-tasks-management setup: the plugin data dir is not known, so no rule, reference or tool shim was installed or updated (a guessed path is never written)',
    })
    expect(shimDir(CONFIG, 'darwin', '/r', '/r/bin/x')).toEqual({
      ok: false,
      line: "3-pillars-tasks-management setup: the shim folder /r/bin/x/bin lies in the plugin's bin/, so no tool shim was written",
    })
    expect(shimDir(CONFIG, 'darwin', '/r', '/r')).toEqual({
      ok: false,
      line: "3-pillars-tasks-management setup: the shim folder /r/bin lies in the plugin's bin/, so no tool shim was written",
    })
    expect(shimDir(CONFIG, 'darwin', '/r', '/r/.deps')).toEqual({ ok: true, dir: '/r/.deps/bin' })
    expect(shimDir(CONFIG, 'darwin', '/r', '/r/binx')).toEqual({ ok: true, dir: '/r/binx/bin' })
  })
})

describe('the machine (increment 5b)', () => {
  test('a missing path is told apart from a refusal by the host text', () => {
    expect(isMissing('3-pillars-tasks-management: $.fs.stat(/x) failed: ENOENT')).toBe(true)
    expect(isMissing('3-pillars-tasks-management: $.fs.stat(/x) failed: EACCES')).toBe(false)
    expect(isMissing('3-pillars-tasks-management: $.fs.stat(/x) failed: ENOENT, and more')).toBe(false)
  })

  test('a relative path is made absolute from the session folder; an absolute one is kept as it is', () => {
    expect(absolutePath('darwin', '/w', 'bin')).toBe('/w/bin')
    expect(absolutePath('darwin', '/w/', './bin/')).toBe('/w/bin')
    expect(absolutePath('linux', '/w', '.')).toBe('/w')
    expect(absolutePath('linux', '/w', '../x/node')).toBe('/w/../x/node')
    expect(absolutePath('linux', '/w', '/opt/homebrew/bin')).toBe('/opt/homebrew/bin')
    expect(absolutePath('win32', 'C:\\w', 'bin')).toBe('C:\\w\\bin')
    expect(absolutePath('win32', 'C:\\w\\', 'a/b')).toBe('C:\\w\\a\\b')
    expect(absolutePath('win32', 'C:\\w', '.')).toBe('C:\\w')
    expect(absolutePath('win32', 'C:\\w', 'D:\\tools')).toBe('D:\\tools')
    expect(absolutePath('win32', 'C:\\w', '\\\\server\\share')).toBe('\\\\server\\share')
  })

  test('on win32 a path rooted with no drive takes the root of the session folder, and a drive-relative one the root of its drive (change C)', () => {
    expect(absolutePath('win32', 'C:\\w', '\\tools')).toBe('C:\\tools')
    expect(absolutePath('win32', 'C:\\w', '/tools')).toBe('C:\\tools')
    expect(absolutePath('win32', '\\\\srv\\share\\w', '\\tools')).toBe('\\\\srv\\share\\tools')
    expect(absolutePath('win32', '//srv/share/w', '\\tools')).toBe('\\\\srv\\share\\tools')
    // WHY the root (logic.ts absolutePath): the current folder Windows keeps per drive is process state the mod cannot read.
    expect(absolutePath('win32', 'C:\\w', 'C:tools')).toBe('C:\\tools')
    expect(absolutePath('win32', 'C:\\w', 'D:x\\y')).toBe('D:\\x\\y')
    expect(absolutePath('win32', 'C:\\w', 'D:')).toBe('D:\\')
    // Off win32 a backslash is a character of a name, not a root.
    expect(absolutePath('linux', '/w', '\\tools')).toBe('/w/\\tools')
  })

  test('the probe answer of a Node is read as its major and its ABI', () => {
    expect(parseProbe('/n', '26 147\n')).toEqual({ path: '/n', major: 26, abi: '147' })
    expect(parseProbe('/n', 'v26')).toBe(null)
    expect(parseProbe('/n', '')).toBe(null)
  })

  test('PATH is walked as command -v walks it: an empty entry is the working directory, a relative one stays; the picked Node folder goes first', () => {
    expect(pathDirs('darwin', '/usr/bin:.:bin::/opt/homebrew/bin')).toEqual(['/usr/bin', '.', 'bin', '.', '/opt/homebrew/bin'])
    expect(pathDirs('linux', ':/usr/bin')).toEqual(['.', '/usr/bin'])
    expect(pathDirs('linux', '')).toEqual([])
    expect(pathDirs('win32', 'C:\\Program Files\\nodejs;.;;D:/tools;relative')).toEqual(['C:\\Program Files\\nodejs', '.', 'D:/tools', 'relative'])
    expect(pathWith('darwin', '/n/bin', '/usr/bin')).toBe('/n/bin:/usr/bin')
    expect(pathWith('win32', 'C:\\n', 'C:\\w')).toBe('C:\\n;C:\\w')
    expect(pathWith('linux', '/n/bin', '')).toBe('/n/bin')
  })

  test('nvm is looked for in NVM_DIR, else ~/.nvm, and on win32 in NVM_HOME; its versions newest first by number', () => {
    expect(nvmRoot('darwin', { nvmDir: '/opt/nvm', nvmHome: undefined, home: '/h' })).toBe('/opt/nvm/versions/node')
    expect(nvmRoot('linux', { nvmDir: undefined, nvmHome: undefined, home: '/h' })).toBe('/h/.nvm/versions/node')
    expect(nvmRoot('linux', { nvmDir: '', nvmHome: undefined, home: null })).toBe(null)
    expect(nvmRoot('win32', { nvmDir: '/x', nvmHome: 'C:\\nvm', home: 'C:\\Users\\username' })).toBe('C:\\nvm')
    expect(nvmRoot('win32', { nvmDir: '/x', nvmHome: undefined, home: 'C:\\Users\\username' })).toBe(null)
    expect(nvmNewestFirst(['v20.5.1', 'v22.10.0', 'v22.9.3', 'system', 'v26.1.0', 'v20.20.2'])).toEqual(['v26.1.0', 'v22.10.0', 'v22.9.3', 'v20.20.2', 'v20.5.1'])
  })

  test('the Node candidates come in the order of find-node.sh, each path once; THREEP_NODE_CANDIDATES, set even empty, replaces the fixed ones', () => {
    expect(nodeCandidates({ os: 'darwin', pathNode: '/opt/homebrew/bin/node', programFiles: undefined, candidates: undefined, nvm: '/h/.nvm/versions/node', nvmVersions: ['v22.1.0', 'v24.0.0'] })).toEqual([
      '/opt/homebrew/bin/node',
      '/opt/homebrew/opt/node@22/bin/node',
      '/usr/local/bin/node',
      '/h/.nvm/versions/node/v24.0.0/bin/node',
      '/h/.nvm/versions/node/v22.1.0/bin/node',
    ])
    expect(nodeCandidates({ os: 'linux', pathNode: null, programFiles: undefined, candidates: undefined, nvm: null, nvmVersions: [] })).toEqual([
      '/opt/homebrew/opt/node@22/bin/node',
      '/opt/homebrew/bin/node',
      '/usr/local/bin/node',
    ])
    expect(nodeCandidates({ os: 'linux', pathNode: '/p/node', programFiles: undefined, candidates: '/a/node::/b/node', nvm: null, nvmVersions: [] })).toEqual(['/p/node', '/a/node', '/b/node'])
    expect(nodeCandidates({ os: 'linux', pathNode: null, programFiles: undefined, candidates: '', nvm: '/h/.nvm/versions/node', nvmVersions: ['v22.1.0'] })).toEqual(['/h/.nvm/versions/node/v22.1.0/bin/node'])
    expect(nodeCandidates({ os: 'win32', pathNode: 'C:\\Program Files\\nodejs\\node.exe', programFiles: 'C:\\Program Files', candidates: undefined, nvm: 'C:\\nvm', nvmVersions: ['v22.1.0'] })).toEqual([
      'C:\\Program Files\\nodejs\\node.exe',
      'C:\\nvm\\v22.1.0\\node.exe',
    ])
    expect(nodeCandidates({ os: 'win32', pathNode: null, programFiles: '', candidates: undefined, nvm: null, nvmVersions: [] })).toEqual(['C:\\Program Files\\nodejs\\node.exe'])
  })

  test('on win32 npm is node.exe with the npm-cli.js beside it; a step runs npm or node as found, any other word as it is', () => {
    expect(npmCliBeside('C:\\Program Files\\nodejs\\node.exe')).toBe('C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js')
    expect(npmCliBeside('C:\\nvm\\v22.1.0\\node.exe')).toBe('C:\\nvm\\v22.1.0\\node_modules\\npm\\bin\\npm-cli.js')
    const npm = ['C:\\n\\node.exe', 'C:\\n\\node_modules\\npm\\bin\\npm-cli.js']
    expect(stepArgv(['npm', 'ci', '--omit=dev'], 'C:\\n\\node.exe', npm)).toEqual(['C:\\n\\node.exe', 'C:\\n\\node_modules\\npm\\bin\\npm-cli.js', 'ci', '--omit=dev'])
    expect(stepArgv(['node', 'x.js'], '/n/node', ['/n/npm'])).toEqual(['/n/node', 'x.js'])
    expect(stepArgv(['python3', 'x.py'], '/n/node', ['/n/npm'])).toEqual(['python3', 'x.py'])
    expect(stepArgv(['npm'], '/n/node', ['/n/npm'])).toEqual(['/n/npm'])
  })

  test('the dependencies of a package.json are its keys under "dependencies"; a text that is no such object is null', () => {
    expect(manifestDepNames('{"dependencies":{"better-sqlite3":"12.11.1","b":"1"}}')).toEqual(['better-sqlite3', 'b'])
    expect(manifestDepNames('{"name":"x"}')).toEqual([])
    expect(manifestDepNames('{"dependencies":["a"]}')).toBe(null)
    expect(manifestDepNames('[1]')).toBe(null)
    expect(manifestDepNames('{')).toBe(null)
  })
})

describe('shims and rules together (increment 5c)', () => {
  const P = '3-pillars-tasks-management setup: '
  test('the lock and the record of refusals keep the names install-rules.mjs gave them, and no config may use them in DATA', () => {
    expect([RULES_LOCK, RULES_NOTICES]).toEqual(['.rules-install.lock', '.rules-install-notices.json'])
    const deps = structuredClone(RAW.deps)
    deps.lock.dir = '.rules-install.lock'
    expect(errorsOf(rawWith({ deps }))).toEqual(['the config puts two things at DATA/.rules-install.lock'])
    expect(errorsOf(rawWith({ shims: { from: 'bin', dir: '.rules-install-notices.json' } }))).toEqual(['the config puts two things at DATA/.rules-install-notices.json'])
  })
  test('the shims report: each error for the person, one line of what changed for the debug log, nothing when all were current', () => {
    const results: FileResult[] = [
      { action: 'written', file: '/d/bin/prrdgrep', backup: null },
      { action: 'unchanged', file: '/d/bin/trddgrep' },
      { action: 'removed', file: '/d/bin/retired' },
      { action: 'left', file: '/d/bin/newtool', why: 'stale here but written by newer version 9.9.9' },
      { action: 'error', file: '/d/bin/x', why: 'EACCES' },
    ]
    expect(shimReport(CONFIG, 'darwin', results, '/d/bin')).toEqual({
      lines: [`${P}error on shim /d/bin/x: EACCES`],
      detail: ['tool shims in /d/bin: written prrdgrep, removed retired, left newtool (stale here but written by newer version 9.9.9), error x (EACCES)'],
    })
    expect(shimReport(CONFIG, 'darwin', [{ action: 'unchanged', file: '/d/bin/trddgrep' }], '/d/bin')).toEqual({ lines: [], detail: [] })
  })
  test('the rules report: written, backups, fresh refusals, errors and a stopped group for the person; all of it, the copies left and the count for the debug log', () => {
    const results: FileResult[] = [
      { action: 'written', file: '/r/a.md', backup: null },
      { action: 'written', file: '/r/b.md', backup: { path: '/r/b.md.bak-1', deduped: false } },
      { action: 'written', file: '/r/c.md', backup: { path: '/r/c.md.bak-0', deduped: true } },
      { action: 'refused', file: '/r/d.md', why: 'no marker', sha: 's1' },
      { action: 'refused', file: '/r/e.md', why: 'no marker', sha: 's2' },
      { action: 'left', file: '/r/f.md', why: 'another DATA dir' },
      { action: 'unchanged', file: '/r/g.md' },
      { action: 'error', file: '/r/h.md', why: 'bad' },
    ]
    const stopped = 'a file of an earlier group failed to install, so the groups after it were not installed or updated this session'
    expect(rulesReport(CONFIG, 'darwin', results, true, ['/r/d.md:s1'])).toEqual({
      lines: [
        `${P}installed or updated: a.md, b.md, c.md`,
        `${P}backed up /r/b.md to /r/b.md.bak-1 before overwriting it (your edit there no longer applies)`,
        `${P}/r/c.md overwritten; its previous bytes were already saved in /r/c.md.bak-0`,
        `${P}refused /r/d.md: no marker`,
        `${P}error on /r/h.md: bad`,
        `${P}${stopped}`,
      ],
      detail: [
        'installed or updated: a.md, b.md, c.md',
        'backed up /r/b.md to /r/b.md.bak-1 before overwriting it (your edit there no longer applies)',
        '/r/c.md overwritten; its previous bytes were already saved in /r/c.md.bak-0',
        'refused /r/d.md: no marker',
        'refused /r/e.md: no marker',
        'error on /r/h.md: bad',
        stopped,
        'left /r/f.md: another DATA dir',
        '1 file(s) already current',
      ],
    })
  })
  test('the record of refusals: its text, its keys, and none when it is missing or not of its shape', () => {
    expect(refusalKey({ file: '/r/d.md', sha: 's1' })).toBe('/r/d.md:s1')
    expect(noticesText(['/r/d.md:s1'])).toBe('{"refusals":["/r/d.md:s1"]}\n')
    expect(noticesSeen(noticesText(['/r/d.md:s1']))).toEqual(['/r/d.md:s1'])
    expect(noticesSeen(null)).toEqual([])
    expect(noticesSeen('{')).toEqual([])
    expect(noticesSeen('{"refusals":"a"}')).toEqual([])
    expect(noticesSeen('{"refusals":["a",1]}')).toEqual(['a'])
  })
  test('the outcome: failed on an error or a stopped group, updated when a file was written or removed, else none', () => {
    expect(filesOutcome([], false)).toBe('none')
    expect(filesOutcome([{ action: 'unchanged', file: 'a' }, { action: 'left', file: 'b', why: 'x' }], false)).toBe('none')
    expect(filesOutcome([{ action: 'removed', file: 'a' }], false)).toBe('updated')
    expect(filesOutcome([{ action: 'written', file: 'a', backup: null }], true)).toBe('failed')
    expect(filesOutcome([{ action: 'error', file: 'a', why: 'x' }], false)).toBe('failed')
  })
  test('the last segment of a path, with the separators of the system, and the two stop lines', () => {
    expect([baseOf('darwin', '/a/b/c.md'), baseOf('win32', 'C:\\a\\b.md'), baseOf('linux', 'a\\b'), baseOf('linux', 'c')]).toEqual(['c.md', 'b.md', 'a\\b', 'c'])
    expect(filesStopLine(CONFIG, 'no Node 18 or newer was found')).toBe(`${P}no Node 18 or newer was found, so no rule, reference or tool shim was installed or updated`)
    expect(lockLostLine(CONFIG, '/d/.rules-install.lock')).toBe(`${P}the lock /d/.rules-install.lock no longer held the token of this session, so the rules were left to the session that holds it`)
  })
  test('a look held back by a hook is the unknown shape of the stat types; a link that leads nowhere is not one (change C)', () => {
    expect(isHeldBack({ kind: 'other', size: 0, mtimeMs: 0, isLink: true })).toBe(true)
    // As measured for a link that leads nowhere (2026-11-28): its own size and time.
    expect(isHeldBack({ kind: 'other', size: 150, mtimeMs: 1795880097116, isLink: true })).toBe(false)
    expect(isHeldBack({ kind: 'other', size: 0, mtimeMs: 0, isLink: true, realPath: '/x' })).toBe(false)
    expect(isHeldBack({ kind: 'file', size: 0, mtimeMs: 0, isLink: true })).toBe(false)
    expect(isHeldBack({ kind: 'other', size: 0, mtimeMs: 0, isLink: false })).toBe(false)
  })
  test('the lines of a refused look and of the record of refusals (change C)', () => {
    expect(lookLine(CONFIG, '/root', 'EACCES', FILES_STOPPED)).toBe(`${P}/root could not be checked (EACCES), so the shims and rules stopped there`)
    expect(lookLine(CONFIG, 'bin/lib/trddgrep.mjs', 'EACCES', BUNDLES_STOPPED)).toBe(`${P}bin/lib/trddgrep.mjs could not be checked (EACCES), so the check of the bundles stopped there`)
    expect(recordReadLine(CONFIG, '/d/.rules-install-notices.json', 'EACCES')).toBe(`${P}the record of refusals /d/.rules-install-notices.json could not be read (EACCES), so every refusal was shown again and the record was not updated`)
    expect(recordWriteLine('/d/.rules-install-notices.json', 'EACCES')).toBe('the record of refusals /d/.rules-install-notices.json was not written (EACCES)')
  })
})

// TRDD-20HF9816 (GitHub issue 53): the path function puts the shim folder first on PATH, so a bare trddgrep, prrdgrep or
// specgrep runs this plugin's tools. One row for each case in which it does nothing, and the two in which it acts.
describe('path (TRDD-20HF9816)', () => {
  const BASE = { os: 'darwin', data: '/d', shims: true, done: { dir: '/d/bin', without: [] }, harness: false, path: '/usr/bin:/bin' }
  test('the shim folder the shims function wrote goes first on PATH', () => {
    expect(pathDecision(BASE)).toEqual({ action: 'set', path: '/d/bin:/usr/bin:/bin' })
  })
  test('nothing when PATH is empty or not set, since a PATH of the shim folder alone would leave out the bash the shims start with', () => {
    expect(pathDecision({ ...BASE, path: '' })).toEqual({
      action: 'none',
      outcome: 'skip',
      why: 'PATH is empty or not set, and a PATH of the shim folder alone would leave out bash, which the shims start with, and every other command',
    })
  })
  test('nothing is written when the shim folder is already the first entry; an entry further on does not count as first', () => {
    expect(pathDecision({ ...BASE, path: '/d/bin:/usr/bin' })).toEqual({ action: 'none', outcome: 'none', why: '/d/bin is already the first entry of PATH' })
    expect(pathDecision({ ...BASE, path: '/usr/bin:/d/bin' })).toEqual({ action: 'set', path: '/d/bin:/usr/bin:/d/bin' })
  })
  test('nothing on win32, where the shims are bash files', () => {
    expect(pathDecision({ ...BASE, os: 'win32', path: 'C:\\Windows' })).toEqual({ action: 'none', outcome: 'skip', why: 'the shims are bash files, which Windows does not run by their bare name' })
  })
  test('nothing when the data folder is not known', () => {
    expect(pathDecision({ ...BASE, data: null, done: null })).toEqual({ action: 'none', outcome: 'skip', why: 'the plugin data folder is not known' })
  })
  test('nothing when the shims function is switched off', () => {
    expect(pathDecision({ ...BASE, shims: false, done: null })).toEqual({ action: 'none', outcome: 'skip', why: 'the shims function is switched off' })
  })
  test('nothing when the shims function stopped before it had checked the shim of every tool', () => {
    expect(pathDecision({ ...BASE, done: null })).toEqual({ action: 'none', outcome: 'skip', why: 'the shims function stopped before it had checked the shim of every tool' })
  })
  test('nothing when the shims function left a tool of this plugin without its shim in that folder', () => {
    expect(pathDecision({ ...BASE, done: { dir: '/d/bin', without: ['prrdgrep', 'trddgrep'] } })).toEqual({
      action: 'none',
      outcome: 'skip',
      why: 'the shims function left prrdgrep, trddgrep without a shim of this copy in /d/bin',
    })
  })
  test('nothing in a session of the AI Maestro harness, whose own launcher must keep answering the bare names', () => {
    expect(pathDecision({ ...BASE, harness: true })).toEqual({ action: 'none', outcome: 'skip', why: 'AIM_AGENT_NAME is set: in a session of the AI Maestro harness its own launcher must keep answering the bare names' })
  })
})
