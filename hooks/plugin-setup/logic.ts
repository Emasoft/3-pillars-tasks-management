// plugin-setup (TRDD-P0F9IGRW Plan v2 item 3, increment 5a): the setup mod a plugin runs when a session starts. It reads
// a declarative config, setup.config.json at the plugin root, and decides from that config and a snapshot of the machine:
//   bundles  name each bundle declared for this platform that is missing or empty, with the way to get it back; it
//          runs nothing, since the plugin ships its bundles built and users never compile (TRDD-0IKZJBOO);
//   deps   install the declared extra dependencies into the plugin data dir (DATA), only when the Node ABI, the
//          manifests or an installed package changed, keeping the two stamps and the mkdir lock;
//   shims  write DATA/<shims.dir>/<tool>, a frozen bash path to each executable of the plugin's <shims.from>/, and remove
//          stale ones, as scripts/install-rules.mjs installShims did;
//   rules  copy each declared rule group (here rules/references/*.md to DATA/rules-reference/ and rules/*.md to the
//          config dir's rules/), every copy marked with this plugin's name, its version and the sha256 of its body.
// Pure decisions and texts only: no file, process or network access, and no clock.
//
// WHY this file imports nothing, not even a type of a sibling mod: another plugin reuses the mod by copying this file
// and writing its own config, and Node 22.18 or later can then import it as it is (tests/plugin-setup-config.test.mjs
// does). The wiring (increments 5b to 5d) probes the machine, runs the commands, writes the files, and owns the switch of
// each function (PRRD G58.1) and the debug log (PRRD G59.1); every decision below takes its function's switch as input.
//
// WHY the texts are spelled as they are: with this plugin's config the rule marker line, the shim marker and baked-root
// lines, the .node-abi stamp and the .src-version stamp come out as scripts/install-rules.mjs and scripts/ensure-deps.sh
// wrote them. The switch from those two SessionStart scripts to this mod then refuses no installed rule, leaves no shim
// that scripts/uninstall-rules.mjs cannot find, and reinstalls nothing (tests/plugin-setup-config.test.mjs checks each).

export const MOD = 'plugin-setup'
/**
 * WHY 2 (TRDD-0IKZJBOO): schema 1 had build, a script a session start ran when a bundle was missing, and a session start
 * runs none now. A copy of the config made for schema 1 is refused, so its build is never read as if it still ran.
 */
export const SCHEMA = 2
/**
 * The functions, in the order a session start runs them: the bundles first, then what may load them. The shims come
 * before the rules, as in scripts/install-rules.mjs, so a rule never names a shim that is not there yet.
 */
export const FUNCTIONS = ['bundles', 'deps', 'shims', 'rules', 'path'] as const
export type SetupFunction = (typeof FUNCTIONS)[number]

/** The names Node and the build matrices use: os darwin, linux or win32; arch x64 or arm64 (others pass as reported). */
export type Platform = { os: string; arch: string }

export type DepsConfig = {
  /** Files of the plugin root, copied into DATA under their own name before an install; their bytes, in this order, make the manifest stamp. */
  manifests: string[]
  /** The only packages the first manifest may list under "dependencies"; check is a file under DATA that exists once the package is installed. */
  packages: { name: string; check: string }[]
  /** The commands of an install, run in order, each in its cwd under DATA, with no shell. */
  steps: { argv: string[]; cwd: string }[]
  /** The Node major range the installed packages are built for. */
  node: { min: number; max: number }
  /** File names in DATA: the Node ABI the packages were built for, and the manifest stamp they were installed from. */
  abiStamp: string
  lockStamp: string
  /**
   * The install lock, a directory in DATA made by an atomic mkdir, with its owner record beside it (DEPS_LOCK_TAKE):
   * broken at once when its session and its step no longer run, else once it is older than staleMs; after waitMs of
   * waiting (AWAITED_LOCK_WAIT_MS at most in a session that is not interactive, lockWaitMs) the session skips.
   */
  lock: { dir: string; staleMs: number; waitMs: number }
}

/**
 * Files <from>/*.md of the plugin root copied into <base>/<to>, where base is DATA or the Claude config dir. shared: the
 * folder is shared by every install of the plugin (a dev checkout and a marketplace copy at the same version), so a copy
 * naming another existing DATA dir is left alone instead of being rewritten on every session by each in turn.
 */
export type RuleGroup = { from: string; base: 'data' | 'config'; to: string; shared: boolean }
/** dataDir: the DATA dir, as ~/<rel> under the home folder; binDir: the absolute shim folder, quoted for a POSIX shell. */
export type TokenValue = 'dataDir' | 'binDir'

export type SetupConfig = {
  schema: 2
  /** The plugin's name: it starts every line the mod writes and every marker it reads. */
  plugin: string
  /** Platform key (*, an os, or <os>-<arch>) to the bundles that platform needs; a platform needs the union of the keys that match it. */
  bundles: Record<string, string[]>
  /**
   * The skill of this plugin that rebuilds the bundles from the source: the line for a bundle that is not there names it,
   * as /<plugin>:<rebuildSkill>, for somebody who changed the source. null: the plugin has none, and the line says less.
   */
  rebuildSkill: string | null
  /** null: the plugin has no extra dependencies. */
  deps: DepsConfig | null
  /** Rule groups, installed in this order; an error in one group stops the groups after it. Tokens are {{NAME}} in the shipped text. */
  rules: { groups: RuleGroup[]; tokens: Record<string, TokenValue> }
  /** Shims for <from>/ executables go to DATA/<dir>/; dataDirEnv opts in to exporting the DATA path. */
  shims: { from: string; dir: string; dataDirEnv?: string }
}

// ---------------------------------------------------------------------------------------------------------------------
// The config

export type ParsedConfig = { ok: true; config: SetupConfig } | { ok: false; errors: string[] }

// Lower-case words of letters and digits joined by single hyphens; a digit may lead (3-pillars-tasks-management). Only
// these characters, so a plugin name goes into the marker patterns as it is; a skill name follows the same rule. WHY three
// plain checks and no repeated group: a pattern with a quantified group is a ReDoS finding of the CPV scan, though this
// one could not backtrack.
const isKebabName = (s: string): boolean => /^[a-z0-9][a-z0-9-]*$/.test(s) && !s.endsWith('-') && !s.includes('--')
const BUNDLE_KEY_RE = /^(?:\*|(?:darwin|linux|win32)(?:-(?:x64|arm64))?)$/
const FILE_NAME_RE = /^(?!\.{1,2}$)[A-Za-z0-9._-]+$/
const TOKEN_RE = /^[A-Z0-9_]+$/
const ENV_RE = /^[A-Z_][A-Z0-9_]*$/
const NPM_NAME_RE = /^(?:@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/
const CONTROL_RE = /[\u0000-\u001f\u007f]/

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** A relative path written with /, with no empty, . or .. segment; "." alone only where dotOk. */
function isRelPath(v: unknown, dotOk = false): v is string {
  if (typeof v !== 'string') return false
  if (dotOk && v === '.') return true
  if (v === '' || v.startsWith('/') || v.includes('\\') || /^[A-Za-z]:/.test(v) || CONTROL_RE.test(v)) return false
  return v.split('/').every((s) => s !== '' && s !== '.' && s !== '..')
}

function isWords(v: unknown, emptyOk: boolean): v is string[] {
  return Array.isArray(v) && (emptyOk || v.length > 0) && v.every((s) => typeof s === 'string' && s !== '' && !CONTROL_RE.test(s))
}

function isCount(v: unknown, max: number): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 1 && v <= max
}

/** Every key of `allowed` must be there and no other: a misspelt key is an error, never a silent default. */
function keysOnly(v: Record<string, unknown>, allowed: readonly string[], where: string, errors: string[]): void {
  for (const k of Object.keys(v)) if (!allowed.includes(k)) errors.push(`${where} has an unknown key ${JSON.stringify(k)}`)
  for (const k of allowed) if (!Object.hasOwn(v, k)) errors.push(`${where}.${k} is missing`)
}

const baseName = (rel: string): string => rel.split('/').pop() ?? rel
const firstSegment = (rel: string): string => rel.split('/')[0] ?? rel

function parseDeps(v: unknown, errors: string[]): DepsConfig | null {
  if (v === null) return null
  if (!isRecord(v)) {
    errors.push('deps must be an object, or null when the plugin has no extra dependencies')
    return null
  }
  keysOnly(v, ['manifests', 'packages', 'steps', 'node', 'abiStamp', 'lockStamp', 'lock'], 'deps', errors)
  const manifests = isWords(v.manifests, false) && v.manifests.every((m) => isRelPath(m)) ? [...v.manifests] : null
  if (manifests === null) errors.push('deps.manifests must be a non-empty list of relative paths')
  else if (new Set(manifests.map(baseName)).size !== manifests.length) errors.push('deps.manifests names two files of one name (each is copied into DATA under its own name)')
  const packages: { name: string; check: string }[] = []
  if (!Array.isArray(v.packages) || v.packages.length === 0) errors.push('deps.packages must be a non-empty list')
  else
    v.packages.forEach((p: unknown, i: number) => {
      if (!isRecord(p)) return void errors.push(`deps.packages[${i}] must be an object`)
      keysOnly(p, ['name', 'check'], `deps.packages[${i}]`, errors)
      if (typeof p.name !== 'string' || !NPM_NAME_RE.test(p.name)) errors.push(`deps.packages[${i}].name must be an npm package name`)
      if (!isRelPath(p.check)) errors.push(`deps.packages[${i}].check must be a relative path`)
      if (typeof p.name === 'string' && typeof p.check === 'string') packages.push({ name: p.name, check: p.check })
    })
  if (new Set(packages.map((p) => p.name)).size !== packages.length) errors.push('deps.packages names a package twice')
  const steps: { argv: string[]; cwd: string }[] = []
  if (!Array.isArray(v.steps) || v.steps.length === 0) errors.push('deps.steps must be a non-empty list')
  else
    v.steps.forEach((s: unknown, i: number) => {
      if (!isRecord(s)) return void errors.push(`deps.steps[${i}] must be an object`)
      keysOnly(s, ['argv', 'cwd'], `deps.steps[${i}]`, errors)
      if (!isWords(s.argv, false)) errors.push(`deps.steps[${i}].argv must be a non-empty list of words`)
      if (!isRelPath(s.cwd, true)) errors.push(`deps.steps[${i}].cwd must be "." or a relative path`)
      if (isWords(s.argv, false) && typeof s.cwd === 'string') steps.push({ argv: [...s.argv], cwd: s.cwd })
    })
  let node = { min: 0, max: 0 }
  if (!isRecord(v.node)) errors.push('deps.node must be an object')
  else {
    keysOnly(v.node, ['min', 'max'], 'deps.node', errors)
    if (!isCount(v.node.min, 999) || !isCount(v.node.max, 999) || v.node.min > v.node.max) errors.push('deps.node must hold whole majors with min <= max')
    else node = { min: v.node.min, max: v.node.max }
  }
  for (const k of ['abiStamp', 'lockStamp'] as const) {
    const name = v[k]
    if (typeof name !== 'string' || !FILE_NAME_RE.test(name)) errors.push(`deps.${k} must be a file name`)
  }
  let lock = { dir: '', staleMs: 0, waitMs: 0 }
  if (!isRecord(v.lock)) errors.push('deps.lock must be an object')
  else {
    keysOnly(v.lock, ['dir', 'staleMs', 'waitMs'], 'deps.lock', errors)
    if (typeof v.lock.dir !== 'string' || !FILE_NAME_RE.test(v.lock.dir)) errors.push('deps.lock.dir must be a file name')
    if (!isCount(v.lock.staleMs, 86_400_000) || !isCount(v.lock.waitMs, 86_400_000)) errors.push('deps.lock.staleMs and deps.lock.waitMs must be whole milliseconds from 1 to one day')
    else lock = { dir: String(v.lock.dir), staleMs: v.lock.staleMs, waitMs: v.lock.waitMs }
  }
  return { manifests: manifests ?? [], packages, steps, node, abiStamp: String(v.abiStamp), lockStamp: String(v.lockStamp), lock }
}

function parseRules(v: unknown, errors: string[]): SetupConfig['rules'] {
  const rules: SetupConfig['rules'] = { groups: [], tokens: {} }
  if (!isRecord(v)) {
    errors.push('rules must be an object')
    return rules
  }
  keysOnly(v, ['groups', 'tokens'], 'rules', errors)
  if (!Array.isArray(v.groups)) errors.push('rules.groups must be a list')
  else
    v.groups.forEach((g: unknown, i: number) => {
      if (!isRecord(g)) return void errors.push(`rules.groups[${i}] must be an object`)
      keysOnly(g, ['from', 'base', 'to', 'shared'], `rules.groups[${i}]`, errors)
      if (!isRelPath(g.from)) errors.push(`rules.groups[${i}].from must be a relative path`)
      if (g.base !== 'data' && g.base !== 'config') errors.push(`rules.groups[${i}].base must be "data" or "config"`)
      if (!isRelPath(g.to)) errors.push(`rules.groups[${i}].to must be a relative path`)
      if (typeof g.shared !== 'boolean') errors.push(`rules.groups[${i}].shared must be true or false`)
      if (isRelPath(g.from) && (g.base === 'data' || g.base === 'config') && isRelPath(g.to) && typeof g.shared === 'boolean')
        rules.groups.push({ from: g.from, base: g.base, to: g.to, shared: g.shared })
    })
  const folders = rules.groups.map((g) => `${g.base}:${g.to}`)
  if (new Set(folders).size !== folders.length) errors.push('rules.groups copies two groups into one folder')
  if (!isRecord(v.tokens)) errors.push('rules.tokens must be an object')
  else
    for (const [name, value] of Object.entries(v.tokens)) {
      if (!TOKEN_RE.test(name)) errors.push(`rules.tokens has a name that is not A-Z, 0-9 and _: ${JSON.stringify(name)}`)
      else if (value !== 'dataDir' && value !== 'binDir') errors.push(`rules.tokens.${name} must be "dataDir" or "binDir"`)
      else rules.tokens[name] = value
    }
  return rules
}

/** Validates a parsed setup.config.json. Every problem is listed, not only the first, and nothing is defaulted. */
export function parseConfig(value: unknown): ParsedConfig {
  if (!isRecord(value)) return { ok: false, errors: ['the config is not a JSON object'] }
  const errors: string[] = []
  keysOnly(value, ['schema', 'plugin', 'bundles', 'rebuildSkill', 'deps', 'rules', 'shims'], 'the config', errors)
  if (value.schema !== SCHEMA) errors.push(`the config schema must be ${SCHEMA}`)
  const plugin = typeof value.plugin === 'string' && isKebabName(value.plugin) ? value.plugin : ''
  if (plugin === '') errors.push('plugin must be a kebab-case plugin name')

  const bundles: Record<string, string[]> = {}
  if (!isRecord(value.bundles) || Object.keys(value.bundles).length === 0) errors.push('bundles must be an object with at least one platform key')
  else
    for (const [key, list] of Object.entries(value.bundles)) {
      if (!BUNDLE_KEY_RE.test(key)) {
        errors.push(`bundles has an unknown platform key ${JSON.stringify(key)} (use *, an os or <os>-<arch>: darwin, linux, win32; x64, arm64)`)
        continue
      }
      if (!isWords(list, false) || !list.every((p) => isRelPath(p))) {
        errors.push(`bundles.${key} must be a non-empty list of relative paths`)
        continue
      }
      if (new Set(list).size !== list.length) errors.push(`bundles.${key} lists a path twice`)
      bundles[key] = [...list]
    }

  // WHY a name and not a command: the line builds /<plugin>:<name> from it, the way a person types a skill of a plugin.
  const rebuildSkill = value.rebuildSkill === null || (typeof value.rebuildSkill === 'string' && isKebabName(value.rebuildSkill)) ? value.rebuildSkill : undefined
  if (rebuildSkill === undefined) errors.push('rebuildSkill must be a kebab-case skill name, or null when the plugin has no skill that rebuilds its bundles')

  const deps = parseDeps(value.deps, errors)
  const rules = parseRules(value.rules, errors)

  let shims: SetupConfig['shims'] = { from: '', dir: '' }
  if (!isRecord(value.shims)) errors.push('shims must be an object')
  else {
    const hasDataDirEnv = Object.hasOwn(value.shims, 'dataDirEnv')
    const dataDirEnv = value.shims.dataDirEnv
    keysOnly(value.shims, hasDataDirEnv ? ['from', 'dir', 'dataDirEnv'] : ['from', 'dir'], 'shims', errors)
    if (!isRelPath(value.shims.from)) errors.push('shims.from must be a relative path')
    if (!isRelPath(value.shims.dir)) errors.push('shims.dir must be a relative path')
    if (hasDataDirEnv && (typeof dataDirEnv !== 'string' || !ENV_RE.test(dataDirEnv))) errors.push('shims.dataDirEnv must be an environment variable name')
    if (isRelPath(value.shims.from) && isRelPath(value.shims.dir) && (!hasDataDirEnv || typeof dataDirEnv === 'string')) {
      shims = { from: value.shims.from, dir: value.shims.dir }
      if (hasDataDirEnv && typeof dataDirEnv === 'string') shims.dataDirEnv = dataDirEnv
    }
  }

  // The names this config puts at the top of DATA must differ, or one function would write over another's files. The lock
  // and the record of refusals of the shims and rules have fixed names (RULES_LOCK, RULES_NOTICES), so a config may not
  // use them either.
  const top: string[] = [RULES_LOCK, RULES_NOTICES]
  if (deps !== null) top.push(deps.abiStamp, deps.lockStamp, deps.lock.dir, ...deps.manifests.map(baseName))
  top.push(...rules.groups.filter((g) => g.base === 'data').map((g) => firstSegment(g.to)))
  if (shims.dir !== '') top.push(firstSegment(shims.dir))
  const twice = [...new Set(top.filter((n, i) => n !== '' && top.indexOf(n) !== i))]
  if (twice.length) errors.push(`the config puts two things at ${twice.map((n) => `DATA/${n}`).join(', ')}`)

  if (errors.length) return { ok: false, errors }
  return { ok: true, config: { schema: SCHEMA, plugin, bundles, rebuildSkill: rebuildSkill ?? null, deps, rules, shims } }
}

// ---------------------------------------------------------------------------------------------------------------------
// Paths and bytes

/** base joined with a relative path of the config, with the separator of os; "." is base itself. */
export function joinPath(os: string, base: string, rel: string): string {
  if (rel === '.') return base
  const sep = os === 'win32' ? '\\' : '/'
  const trimmed = base.endsWith('/') || (os === 'win32' && base.endsWith('\\')) ? base.slice(0, -1) : base
  return [trimmed, ...rel.split('/')].join(sep)
}

/** The folder of an absolute path, as a POSIX dirname gives it (and \\ also counts as a separator on win32). */
export function dirOf(os: string, p: string): string {
  const at = os === 'win32' ? Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\')) : p.lastIndexOf('/')
  if (at < 0) return '.'
  return at === 0 ? p.slice(0, 1) : p.slice(0, at)
}

export const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s)
export const fromUtf8 = (b: Uint8Array): string => new TextDecoder().decode(b)

export function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return [...digest].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// ---------------------------------------------------------------------------------------------------------------------
// bundles

/**
 * What $.session.machine() reports (uname -s and -m, Windows_NT on Windows), in the names of the config's platform keys.
 * null when the system is none of darwin, linux and win32.
 */
export function platformOf(system: string, machine: string): Platform | null {
  const os = system === 'Darwin' ? 'darwin' : system === 'Linux' ? 'linux' : system === 'Windows_NT' ? 'win32' : null
  if (os === null) return null
  const m = machine.toLowerCase()
  const arch = m === 'x86_64' || m === 'amd64' || m === 'x64' ? 'x64' : m === 'arm64' || m === 'aarch64' ? 'arm64' : m
  return { os, arch }
}

/** The bundles a platform needs: the union of the keys *, its os and <os>-<arch>, sorted; null when no key matches it. */
export function bundlesFor(config: SetupConfig, p: Platform): string[] | null {
  const keys = ['*', p.os, `${p.os}-${p.arch}`].filter((k) => Object.hasOwn(config.bundles, k))
  if (keys.length === 0) return null
  return [...new Set(keys.flatMap((k) => config.bundles[k] ?? []))].sort()
}

/** What a declared bundle is on disk. Only a regular file of at least one byte is there (present). */
export type BundleState = 'present' | 'missing' | 'empty' | 'not a file'

/** What the check of the bundles leaves undone when the host refuses to show one: it stops there (lookLine). */
export const BUNDLES_STOPPED = 'the check of the bundles stopped there'

export type BundlesDecision =
  | { kind: 'off' }
  | { kind: 'unsupported'; line: string }
  | { kind: 'none'; bundles: string[] }
  | { kind: 'missing'; missing: string[]; line: string }

/**
 * states: what each declared bundle of this platform is, by its relative path; one with no state counts as missing.
 * WHY nothing is run for a bundle that is not there (TRDD-0IKZJBOO): users never compile (USER ruling, 2026-12-03), and
 * the build script this function ran could download a build library at a session start. The plugin ships its bundles
 * built, so one is missing only from a damaged install; the line names it and the way to get it back (bundlesLine).
 * WHY a bundle that differs from the shipped one is not looked for (TRDD-0IKZJBOO Design 5): a rebuild after a change of
 * the source is allowed and would be named at every start. A copy cut short that left a damaged file of some bytes stops
 * its tool with the syntax error of Node, which names the file.
 */
export function bundlesDecision(input: {
  config: SetupConfig
  enabled: boolean
  platform: Platform | null
  states: ReadonlyMap<string, BundleState>
}): BundlesDecision {
  const { config, platform } = input
  if (!input.enabled) return { kind: 'off' }
  if (platform === null) return { kind: 'unsupported', line: `${config.plugin} setup: this system is not darwin, linux or win32, so no bundle was checked` }
  const bundles = bundlesFor(config, platform)
  if (bundles === null) return { kind: 'unsupported', line: `${config.plugin} setup: the setup config declares no bundle for ${platform.os}-${platform.arch}, so none was checked` }
  const gone: { rel: string; state: Exclude<BundleState, 'present'> }[] = []
  for (const rel of bundles) {
    const state = input.states.get(rel) ?? 'missing'
    if (state !== 'present') gone.push({ rel, state })
  }
  if (gone.length === 0) return { kind: 'none', bundles }
  return { kind: 'missing', missing: gone.map((b) => b.rel), line: bundlesLine(config, gone) }
}

/**
 * The line for bundles that are not there: each one and what it is, that the tools that need them cannot run, and how to
 * get them back. WHY an uninstall and an install, each in the scope of the plugin (TRDD-0IKZJBOO Design 6 and 7, tried
 * on 2026-12-24 with a bundle taken away and with one emptied): an update, an install and a marketplace update all
 * succeed and bring nothing back at the same version; an uninstall then an install does, in user, project and local
 * scope, when both name the scope. Without --scope the uninstall takes user and is refused for a project or local install;
 * without --keep-data it also deletes the data folder of the plugin. The mod cannot tell the scope, so the line says
 * where to read it. The rebuild skill is named only where the config names one.
 */
export function bundlesLine(config: SetupConfig, gone: readonly { rel: string; state: Exclude<BundleState, 'present'> }[]): string {
  const each = gone.map((b) => `${b.rel} is ${b.state}`)
  const last = each.pop() ?? ''
  const list = each.length === 0 ? last : `${each.join(', ')} and ${last}`
  const them = gone.length === 1 ? 'it' : 'them'
  const p = config.plugin
  const rebuild = config.rebuildSkill === null ? '' : ` Somebody who changed the source rebuilds ${them} with /${p}:${config.rebuildSkill}.`
  return (
    `${p} setup: ${list}, so the tools that need ${them} cannot run. To get ${them} back, uninstall the plugin with ` +
    `\`claude plugin uninstall ${p} --scope <scope> --keep-data\` (--keep-data keeps its data folder), then install it again with ` +
    `\`claude plugin install ${p} --scope <scope>\`, where <scope> is the scope it is installed in: user, project or local ` +
    `(\`claude plugin list\` shows it). An update brings nothing back at the same version.${rebuild}`
  )
}

// ---------------------------------------------------------------------------------------------------------------------
// deps

/** A Node found on the machine, with the major and the ABI (process.versions.modules) its own probe reported. */
export type ProbedNode = { path: string; major: number; abi: string }

/**
 * The Node the extra dependencies are built for: the first in range whose ABI is the stamped one, else the first in
 * range. WHY the stamp first (TRDD-WSJZJBMS, as ensure-deps.sh passed THREEP_NODE_ABI to pick_node_native): while the
 * Node that built the module is still installed it is picked again, so a session whose PATH leads to another Node in
 * range does not reinstall for that one.
 */
export function chooseNode(probed: readonly ProbedNode[], stampAbi: string | null, range: { min: number; max: number }): ProbedNode | null {
  const inRange = probed.filter((n) => Number.isInteger(n.major) && n.major >= range.min && n.major <= range.max)
  return (stampAbi ? inRange.find((n) => n.abi === stampAbi) : undefined) ?? inRange[0] ?? null
}

const CKSUM_TABLE: readonly number[] = Array.from({ length: 256 }, (_, i) => {
  let c = i << 24
  for (let j = 0; j < 8; j++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1
  return c >>> 0
})
const cksumStep = (crc: number, byte: number): number => ((crc << 8) ^ (CKSUM_TABLE[((crc >>> 24) ^ byte) & 0xff] ?? 0)) >>> 0

/** What POSIX cksum prints for these bytes on its standard input: "<CRC> <length>". */
export function posixCksum(bytes: Uint8Array): string {
  let crc = 0
  for (const b of bytes) crc = cksumStep(crc, b)
  for (let n = bytes.length; n > 0; n = Math.floor(n / 256)) crc = cksumStep(crc, n & 0xff)
  return `${~crc >>> 0} ${bytes.length}`
}

/**
 * The manifest stamp: cksum of the manifests' bytes, one after the other. WHY cksum: scripts/ensure-deps.sh stamped
 * `cat package.json package-lock.json | cksum`, so an install it made reads as current here and is not redone.
 */
export const manifestStamp = (manifests: readonly Uint8Array[]): string => posixCksum(concatBytes(manifests))

/** A stamp file's text as a shell command substitution of `cat` reads it: trailing newlines dropped. null stays null (no file). */
export const stampValue = (text: string | null): string | null => (text === null ? null : text.replace(/\n+$/, ''))

export type DepsDecision =
  | { kind: 'off' }
  | { kind: 'none'; why: string }
  | { kind: 'skip'; line: string }
  | { kind: 'refused'; line: string }
  | {
      kind: 'install'
      reasons: string[]
      node: ProbedNode
      /** Put first on PATH for the steps, so a package manager builds for this Node. */
      pathFirst: string
      copy: { from: string; to: string }[]
      steps: { argv: string[]; cwd: string }[]
      lockDir: string
      /** Written only after every step exited 0 and every check file is there (installOutcome). */
      stamps: { file: string; text: string }[]
    }

export function depsDecision(input: {
  config: SetupConfig
  enabled: boolean
  os: string
  root: string
  data: string | null
  /** The names under "dependencies" of the first manifest; null when it could not be read. */
  manifestDeps: readonly string[] | null
  node: ProbedNode | null
  npm: boolean
  /** The raw texts of the two stamp files; null for a file that is not there. */
  stamps: { abi: string | null; lock: string | null }
  /** manifestStamp of the manifests the plugin ships now. */
  lockStamp: string
  /** The check paths (relative to DATA) that are files. */
  present: ReadonlySet<string>
}): DepsDecision {
  const { config, os, data, node } = input
  const deps = config.deps
  if (!input.enabled) return { kind: 'off' }
  if (deps === null) return { kind: 'none', why: 'no extra dependencies are declared' }
  const who = `${config.plugin} setup`
  if (data === null) return { kind: 'skip', line: `${who}: the plugin data dir is not known, so the extra dependencies were not installed` }
  const manifest = deps.manifests[0] ?? ''
  if (input.manifestDeps === null) return { kind: 'refused', line: `${who}: the dependencies of ${manifest} could not be read, so nothing was installed` }
  const declared = deps.packages.map((p) => p.name)
  const undeclared = [...new Set(input.manifestDeps)].filter((n) => !declared.includes(n)).sort()
  const unlisted = declared.filter((n) => !input.manifestDeps?.includes(n)).sort()
  if (undeclared.length || unlisted.length) {
    const parts: string[] = []
    if (undeclared.length) parts.push(`${manifest} lists ${undeclared.join(', ')}, which the setup config does not declare`)
    if (unlisted.length) parts.push(`the setup config declares ${unlisted.join(', ')}, which ${manifest} does not list`)
    return { kind: 'refused', line: `${who}: ${parts.join('; ')}; nothing was installed` }
  }
  if (node === null) return { kind: 'skip', line: `${who}: no Node ${deps.node.min}-${deps.node.max} was found, so the extra dependencies were not installed` }
  const abi = stampValue(input.stamps.abi)
  const lock = stampValue(input.stamps.lock)
  const reasons: string[] = []
  for (const p of deps.packages) if (!input.present.has(p.check)) reasons.push(`${p.name} is not installed`)
  if (abi !== node.abi) reasons.push(abi === null ? `no Node ABI stamp (now ${node.abi})` : `Node ABI ${abi} -> ${node.abi}`)
  if (lock !== input.lockStamp) reasons.push(lock === null ? 'no manifest stamp' : 'the manifests changed')
  if (reasons.length === 0) return { kind: 'none', why: 'the extra dependencies are up to date' }
  if (!input.npm) return { kind: 'skip', line: `${who}: npm was not found, so the extra dependencies were not installed (${reasons.join('; ')})` }
  return {
    kind: 'install',
    reasons,
    node,
    pathFirst: dirOf(os, node.path),
    copy: deps.manifests.map((m) => ({ from: joinPath(os, input.root, m), to: joinPath(os, data, baseName(m)) })),
    steps: deps.steps.map((s) => ({ argv: [...s.argv], cwd: joinPath(os, data, s.cwd) })),
    lockDir: joinPath(os, data, deps.lock.dir),
    stamps: [
      { file: joinPath(os, data, deps.abiStamp), text: `${node.abi}\n` },
      { file: joinPath(os, data, deps.lockStamp), text: `${input.lockStamp}\n` },
    ],
  }
}

/**
 * One poll of the install lock: how long a session waits between two tries. Whether a lock found is stale, and its
 * break, are decided inside DEPS_LOCK_TAKE, which can ask whether a pid runs (process.kill(pid, 0)) where $ cannot; a
 * session that waited lockWaitMs skips the install (the next session tries again).
 */
export const LOCK_POLL_MS = 1000

/**
 * The longest a session that is not interactive waits for the install lock (TRDD-NE28T28O). WHY: such a session runs
 * the setup inside its session.start hook (start.ts), and $.clock.sleep is the one $ call whose time counts toward the
 * hook's 10 s budget (mods-doc-mods-reference "Limits"). With the whole deps.lock.waitMs (60 s) there, Claude Code
 * skipped the hook before the wait ended and the session never said why it installed nothing: measured 2026-11-28 on
 * Claude Code 2.1.332, claude -p on a scratch home with the lock held by a live process, "session.start hook skipped:
 * ran past its 10s budget" 11.9 s after the rules were done (run P0; 12.2 s and 11.8 s in runs N1 and N2 of change E).
 * The rest of the hook costs little: on a first start that wrote the shims and the rules and then waited 3 s,
 * next.budget.remainingMs read 9997 before the setup and 6953 after it (44 ms of its own code), and 9984 and 6936 with
 * 28 busy loops on the CPU (48 ms; runs B1 and B2). With this cap, 5 s of polls left 4923 ms of the budget on a first
 * start, and 4926 ms with 28 busy loops (read on this code with this plugin's 6 rule files and a harmless deps step,
 * runs B3 and B4; more rule files or a slower machine leave less), and the session says lockGiveUpLine itself: it did
 * in -p (runs P1 and P2, 6 takes, no budget line). An interactive session runs the setup from a timer after its start
 * returns, and in one idle tmux run per tree no budget cut the wait there: a 60 s wait ran to its end, 61 takes and the
 * give-up line, with no error (run I1 on the code before this change, I4 on this code; Claude Code 2.1.332; the SDK
 * and Desktop not run), so it waits the whole deps.lock.waitMs. Evidence: reports_dev/mods-expert-developer-agent/
 * 20261128_212813+0100-ne28-evidence.
 */
export const AWAITED_LOCK_WAIT_MS = 5000

/** How long this session waits for the install lock: deps.lock.waitMs, at most AWAITED_LOCK_WAIT_MS when not interactive. */
export function lockWaitMs(waitMs: number, interactive: boolean): number {
  return interactive ? waitMs : Math.min(waitMs, AWAITED_LOCK_WAIT_MS)
}

/**
 * The line of a session that waited waitMs (lockWaitMs) for the install lock and gave up. A wait shorter than
 * deps.lock.waitMs is the cap of a session that is not interactive, and the line names it, so a 5 s wait does not seem
 * to contradict a config of 60 s.
 */
export function lockGiveUpLine(config: SetupConfig, lockDir: string, waitMs: number): string {
  const capped = config.deps !== null && waitMs < config.deps.lock.waitMs ? ', the longest a session that is not interactive waits for it' : ''
  return `${config.plugin} setup: another install holds ${lockDir} for over ${waitMs / 1000} s${capped}; the extra dependencies were not installed this session`
}

/**
 * The end of an install. The stamps are written only when every step exited 0 and every check file is there, so an
 * install that left a package unloadable is tried again by the next session instead of being stamped as current.
 * failed: the index of the step that exited non-zero, with its exit status (null: killed, or it did not start).
 */
export function installOutcome(
  config: SetupConfig,
  decision: Extract<DepsDecision, { kind: 'install' }>,
  failed: { step: number; exit: number | null } | null,
  presentAfter: ReadonlySet<string>,
): { ok: true; stamps: { file: string; text: string }[] } | { ok: false; line: string } {
  const who = `${config.plugin} setup`
  const packages = (config.deps?.packages ?? []).map((p) => p.name).join(', ')
  if (failed !== null) {
    const argv = decision.steps[failed.step]?.argv.join(' ') ?? `step ${failed.step}`
    const status = failed.exit === null ? 'did not finish' : `exited ${failed.exit}`
    return { ok: false, line: `${who}: \`${argv}\` ${status}; ${packages} not installed, and the next session tries again` }
  }
  const missing = (config.deps?.packages ?? []).filter((p) => !presentAfter.has(p.check)).map((p) => p.check)
  if (missing.length) return { ok: false, line: `${who}: the install exited 0 but ${missing.join(', ')} is missing; nothing was stamped, and the next session tries again` }
  return { ok: true, stamps: decision.stamps }
}

// ---------------------------------------------------------------------------------------------------------------------
// The machine (increment 5b): the pure parts of finding a Node and npm, and of the commands the wiring (register.ts)
// runs. The text the host rejects a missing path with was measured on Claude Code 2.1.332 (a probe session, 2026-11-28):
// "$.fs.stat(<path>) failed: ENOENT".

/** The name of the config at the plugin root. */
export const CONFIG_FILE = 'setup.config.json'

/**
 * A rejection of $.fs that means the path is not there. Any other rejection is a refusal, which register.ts never takes
 * as missing: a check file the host refuses would be reinstalled at every session start with nothing fixed, and a
 * bundle it refuses would be named as missing when it may be there, so the setup stops with a line instead (TRDD-P0F9IGRW
 * Plan v2 item 14, proposal 4).
 */
export const isMissing = (message: string): boolean => / failed: ENOENT$/.test(message)

/** The probe of scripts/find-node.sh without its module load, "<major> <ABI>" from one start (PROBE of bin/trddgrep.mjs). */
export const NODE_PROBE = 'const v = process.versions; v.node.split(".")[0] + " " + v.modules'

/** The fixed POSIX candidates of scripts/find-node.sh, bin/trddgrep.mjs and scripts/build_tools.py, where Homebrew and the Node installer put a Node. */
export const POSIX_NODE_CANDIDATES: readonly string[] = ['/opt/homebrew/opt/node@22/bin/node', '/opt/homebrew/bin/node', '/usr/local/bin/node']

/** A probed Node from the probe's output; null when the output is not "<major> <ABI>". */
export function parseProbe(path: string, stdout: string): ProbedNode | null {
  const m = /^(\d+) (\S+)/.exec(stdout.trim())
  return m === null ? null : { path, major: Number(m[1]), abi: String(m[2]) }
}

export const nodeExe = (os: string): string => (os === 'win32' ? 'node.exe' : 'node')

/**
 * The folders of a PATH value, in order, as command -v walked them in ensure-deps.sh and walks them in find-node.sh: an
 * empty entry stands for the working directory, and a relative entry is looked up from it (the session's, as the hook's
 * was); register.ts makes each one absolute from $.session.cwd() (absolutePath) before it looks in it.
 * On win32, where no command -v ran, empty entries are left out, as bin/trddgrep.mjs nodeCandidates leaves them out.
 */
export function pathDirs(os: string, path: string): string[] {
  if (path === '') return []
  if (os === 'win32') return path.split(';').filter((dir) => dir !== '')
  return path.split(':').map((dir) => (dir === '' ? '.' : dir))
}

/**
 * p made absolute from base, the session folder; an absolute p is returned as it is, and "." segments are dropped.
 * WHY (TRDD-P0F9IGRW Plan v2 item 14, proposal 5): the install steps run with cwd DATA, and the host resolves a
 * relative argv[0], and a relative PATH entry, from the cwd of each call (measured on Claude Code 2.1.332,
 * 2026-11-28). A Node found through a relative entry was then probed in the session folder but not found again from
 * DATA, so npm ran on another Node and the module did not load on the stamped one. Absolute from the start, the probe,
 * the lock, npm and the Node first on the PATH of the steps are all the same file.
 */
export function absolutePath(os: string, base: string, p: string): string {
  const win = os === 'win32'
  if (win ? /^([A-Za-z]:[\\/]|[\\/]{2})/.test(p) : p.startsWith('/')) return p
  const sep = win ? '\\' : '/'
  // WHY a root on win32 (TRDD-P0F9IGRW change C, item 5): a path rooted with no drive ("\\tools") is on the drive of the
  // session folder, and a drive-relative one ("C:tools") is taken from the root of its drive. Windows reads the latter
  // from a current folder it keeps per drive: process state the mod cannot read, and not the same for the probe and for
  // the steps (cwd DATA). The root is the one folder the spelling fixes, so every call names the same file.
  const drive = win ? /^([A-Za-z]:)(?![\\/])/.exec(p) : null
  const rooted = win && /^[\\/](?![\\/])/.test(p)
  const start = drive !== null ? `${drive[1]}\\` : rooted ? winRoot(base) : base
  const parts = (drive !== null ? p.slice(2) : p).split(win ? /[\\/]/ : '/').filter((s) => s !== '' && s !== '.')
  const head = start.endsWith(sep) || (win && start.endsWith('/')) ? start.slice(0, -1) : start
  return parts.length === 0 ? start : [head, ...parts].join(sep)
}

/** The root of a win32 path: "C:\\" for a drive path, "\\\\server\\share\\" for a UNC one; base itself when it is neither. */
function winRoot(base: string): string {
  const unc = /^[\\/]{2}[^\\/]+[\\/][^\\/]+/.exec(base)
  if (unc !== null) return `${unc[0].replace(/\//g, '\\')}\\`
  const drive = /^[A-Za-z]:/.exec(base)
  return drive !== null ? `${drive[0]}\\` : base
}

/** PATH with first in front, as ensure-deps.sh put the picked Node's folder first so npm builds for that Node. */
export const pathWith = (os: string, first: string, path: string): string => (path === '' ? first : `${first}${os === 'win32' ? ';' : ':'}${path}`)

/** The folder nvm keeps its Nodes in: NVM_DIR (else ~/.nvm) then versions/node; on win32 NVM_HOME (nvm-windows). null when unknown. */
export function nvmRoot(os: string, env: { nvmDir: string | undefined; nvmHome: string | undefined; home: string | null }): string | null {
  if (os === 'win32') return env.nvmHome ? env.nvmHome : null
  const base = env.nvmDir ? env.nvmDir : env.home === null ? null : `${env.home}/.nvm`
  return base === null ? null : joinPath(os, base, 'versions/node')
}

const versionKey = (name: string): number[] => (name.match(/\d+/g) ?? ['0']).map(Number)

/** nvm's version folders (v<x>.<y>.<z>) newest first, by number as bin/trddgrep.mjs sorts them; names not starting with v are left out. */
export function nvmNewestFirst(names: readonly string[]): string[] {
  return names
    .filter((n) => n.startsWith('v'))
    .sort((a, b) => {
      const x = versionKey(a)
      const y = versionKey(b)
      for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0)
      return 0
    })
}

/**
 * Where to look for a Node, in the order of scripts/find-node.sh and bin/trddgrep.mjs nodeCandidates, each path once:
 * the first node on PATH; then the fixed candidates, which THREEP_NODE_CANDIDATES replaces when it is set, even empty
 * (candidates: its value, split as PATH is, empty entries left out; undefined when unset), as find-node.sh reads it;
 * then nvm newest first. On win32 the fixed candidate is the Node installer's folder under ProgramFiles. fnm comes after
 * these and is asked by major (fnmArgs), which takes a process. Not ported: the preference of find-node.sh for a
 * module built in <root>/node_modules, which bin/trddgrep.mjs does not port either.
 */
export function nodeCandidates(input: {
  os: string
  pathNode: string | null
  programFiles: string | undefined
  candidates: string | undefined
  nvm: string | null
  nvmVersions: readonly string[]
}): string[] {
  const win = input.os === 'win32'
  const fixed =
    input.candidates !== undefined
      ? input.candidates.split(win ? ';' : ':').filter((c) => c !== '')
      : win
        ? [joinPath('win32', input.programFiles ? input.programFiles : 'C:\\Program Files', 'nodejs/node.exe')]
        : POSIX_NODE_CANDIDATES
  const nvm = input.nvm
  const fromNvm = nvm === null ? [] : nvmNewestFirst(input.nvmVersions).map((v) => joinPath(input.os, nvm, win ? `${v}/node.exe` : `${v}/bin/node`))
  return [...new Set([...(input.pathNode === null ? [] : [input.pathNode]), ...fixed, ...fromNvm])]
}

/** The arguments that ask fnm where its Node of a major is, as bin/trddgrep.mjs asks it. */
export const fnmArgs = (major: number): string[] => ['exec', `--using=${major}`, 'node', '-p', 'process.execPath']

/**
 * npm-cli.js beside a Node on win32, <node folder>\node_modules\npm\bin\npm-cli.js, where the Node installer,
 * nvm-windows and fnm put it. WHY: npm is npm.cmd there, and $.process.run takes an argv and uses no shell, while Windows
 * starts a .cmd only through cmd.exe; so npm runs there as [node.exe, npm-cli.js, ...].
 */
export const npmCliBeside = (node: string): string => joinPath('win32', dirOf('win32', node), 'node_modules/npm/bin/npm-cli.js')

/** A step's argv as it runs: a leading npm becomes the npm command found for the picked Node, node becomes that Node, any other word stays. */
export function stepArgv(argv: readonly string[], node: string, npm: readonly string[]): string[] {
  const [head, ...rest] = argv
  if (head === 'npm') return [...npm, ...rest]
  if (head === 'node') return [node, ...rest]
  return [...argv]
}

/** The names under "dependencies" of a package.json text; [] when it has none; null when it is not a JSON object or the key is not one. */
export function manifestDepNames(text: string): string[] | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(value)) return null
  if (value.dependencies === undefined) return []
  return isRecord(value.dependencies) ? Object.keys(value.dependencies) : null
}

// The lines of the wiring. A config that cannot be used names no plugin, since the name is in the config.
export const configLine = (file: string, why: string): string => `${MOD}: ${file} ${why}, so nothing was checked or installed`
export const machineLine = (why: string): string => `${MOD}: the machine could not be read (${why}), so nothing was checked or installed`
export const cwdLine = (why: string): string => `${MOD}: the session folder could not be read (${why}), so nothing was checked or installed`
export const lookLine = (config: SetupConfig, path: string, why: string, undone: string): string => `${config.plugin} setup: ${path} could not be checked (${why}), so ${undone}`

export const manifestLine = (config: SetupConfig, file: string, why: string): string => `${config.plugin} setup: ${file} could not be read (${why}), so nothing was installed`
export const lockFailLine = (config: SetupConfig, lockDir: string, why: string): string =>
  `${config.plugin} setup: the install lock ${lockDir} could not be taken (${why}); the extra dependencies were not installed this session`
/** A step runner (DEPS_STEP_RUN) found that the lock no longer holds this session's token: another session broke it and holds it. */
export const depsLockLostLine = (config: SetupConfig, lockDir: string): string =>
  `${config.plugin} setup: the install lock ${lockDir} no longer held the token of this session, so the extra dependencies were left to the session that holds it`
export const copyLine = (config: SetupConfig, from: string, to: string, why: string): string =>
  `${config.plugin} setup: ${from} could not be copied to ${to} (${why}); nothing was installed, and the next session tries again`
export const stampLine = (config: SetupConfig, file: string, why: string): string =>
  `${config.plugin} setup: the install finished but ${file} could not be written (${why}); the next session installs again`
export function unlockLine(config: SetupConfig, lockDir: string, why: string): string {
  const minutes = config.deps === null ? 0 : config.deps.lock.staleMs / 60000
  return `${config.plugin} setup: the install lock ${lockDir} could not be removed (${why}); a session ${minutes} minutes after it was taken breaks it`
}

// ---------------------------------------------------------------------------------------------------------------------
// Versions

/** [major, minor, patch, prerelease identifiers or null]. */
export type Semver = [number, number, number, string[] | null]

/**
 * Semver 2.0 over the whole string, as scripts/install-rules.mjs reads it: an optional v, three numbers, an optional
 * -prerelease, an optional +build (dropped: it never orders). null when unparsable, which every caller takes as older.
 */
export function parseSemver(v: string): Semver | null {
  const id = '[0-9A-Za-z-]+'
  const m = new RegExp(`^v?(\\d+)\\.(\\d+)\\.(\\d+)(?:-(${id}(?:\\.${id})*))?(?:\\+${id}(?:\\.${id})*)?$`).exec(v)
  if (m === null) return null
  return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? null : m[4].split('.')]
}

/** Numeric order, never text order (3.10.0 > 3.9.0); a prerelease sorts below its release; identifiers as semver 11. */
export function cmpSemver(a: Semver, b: Semver): -1 | 0 | 1 {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return (a[i] as number) < (b[i] as number) ? -1 : 1
  const pa = a[3]
  const pb = b[3]
  if (pa === null || pb === null) return pa === pb ? 0 : pa === null ? 1 : -1
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i]
    const y = pb[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    const nx = /^\d+$/.test(x)
    const ny = /^\d+$/.test(y)
    if (nx && ny) {
      if (Number(x) !== Number(y)) return Number(x) < Number(y) ? -1 : 1
    } else if (nx !== ny) return nx ? -1 : 1
    else if (x !== y) return x < y ? -1 : 1
  }
  return 0
}

/** The line a session with no usable version leaves; null when the version is semver. */
export function versionLine(config: SetupConfig, version: string): string | null {
  return parseSemver(version) === null ? `${config.plugin} setup: plugin.json version ${version} is not semver, so no rule, reference or shim was installed or updated` : null
}

/** The line when DATA is not known: a guessed path is never written. */
export function noDataLine(config: SetupConfig): string {
  return `${config.plugin} setup: the plugin data dir is not known, so no rule, reference or tool shim was installed or updated (a guessed path is never written)`
}

// ---------------------------------------------------------------------------------------------------------------------
// rules

/** The DATA dir as a rule shows it: ~/<rel> under the home folder on POSIX; as it is otherwise, and always on win32. */
export function shownDataDir(os: string, data: string, home: string): string {
  if (os === 'win32') return data
  const prefix = home.endsWith('/') ? home : `${home}/`
  return data.startsWith(prefix) && data.length > prefix.length ? `~/${data.slice(prefix.length)}` : data
}

/** A path as a POSIX shell takes it in one word: as it is when every character is safe, else single-quoted. */
export function shellArg(s: string): string {
  return /^[A-Za-z0-9_./@%+=:,-]+$/.test(s) ? s : `'${s.split("'").join("'\\''")}'`
}

/** The value of each {{NAME}} token of the config, for this DATA dir. */
export function tokenValues(config: SetupConfig, os: string, data: string, home: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [name, kind] of Object.entries(config.rules.tokens)) out[name] = kind === 'dataDir' ? shownDataDir(os, data, home) : shellArg(joinPath(os, data, config.shims.dir))
  return out
}

/** The folders of each rule group, in install order: from under the plugin root, dest under DATA or the config dir. */
export function ruleTargets(config: SetupConfig, os: string, dirs: { root: string; data: string; configDir: string }): { from: string; dest: string; shared: boolean }[] {
  return config.rules.groups.map((g) => ({ from: joinPath(os, dirs.root, g.from), dest: joinPath(os, g.base === 'data' ? dirs.data : dirs.configDir, g.to), shared: g.shared }))
}

/** The files of a group's folder that are installed: the .md ones, sorted. */
export const ruleFiles = (names: readonly string[]): string[] => names.filter((n) => n.endsWith('.md')).sort()

/** The text a copy carries: the marker line, then the shipped text with its BOM dropped and its tokens filled in. */
export async function renderRule(
  config: SetupConfig,
  text: string,
  version: string,
  tokens: Readonly<Record<string, string>>,
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false; why: string }> {
  // charCodeAt, not a BOM written in the source: an invisible character in code is a finding of the CPV scan.
  let t = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  for (const [name, value] of Object.entries(tokens)) t = t.split(`{{${name}}}`).join(value)
  if (t.includes('{{')) return { ok: false, why: 'an unsubstituted {{ token is left in the shipped text' }
  const body = utf8(t)
  const marker = utf8(`<!-- ${config.plugin}:installed-rule version=${version} sha256=${await sha256Hex(body)} -->\n`)
  return { ok: true, bytes: concatBytes([marker, body]) }
}

/** This plugin's marker on the first line of a copy: the version, the sha256 it carries (null when absent) and the bytes after it. */
export function parseRuleMarker(config: SetupConfig, bytes: Uint8Array): { version: string; hash: string | null; body: Uint8Array } | null {
  const lf = bytes.indexOf(0x0a)
  const first = fromUtf8(lf < 0 ? bytes : bytes.subarray(0, lf)).replace(/\r$/, '')
  const m = new RegExp(`^<!-- ${config.plugin}:installed-rule version=(\\S+)(?: sha256=([0-9a-f]{64}))? -->$`).exec(first)
  if (m === null || m[1] === undefined) return null
  return { version: m[1], hash: m[2] ?? null, body: lf < 0 ? new Uint8Array(0) : bytes.subarray(lf + 1) }
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The DATA dirs a copy's text names, as <dir>/<to>/ of a data group (here <dir>/rules-reference/), as written. */
export function namedDataDirs(config: SetupConfig, text: string): string[] {
  const out = new Set<string>()
  for (const g of config.rules.groups.filter((x) => x.base === 'data'))
    for (const m of text.matchAll(new RegExp(`([^\\s\`'"()<>]+)/${escapeRe(g.to)}/`, 'g'))) if (m[1] !== undefined) out.add(m[1])
  return [...out]
}

export type RuleDecision =
  | { action: 'write'; backup: boolean }
  | { action: 'unchanged' }
  | { action: 'left'; why: string }
  | { action: 'refused'; why: string; sha: string }

/**
 * One copy, as scripts/install-rules.mjs installOne decided it. cur: the bytes at the destination (null: none). named:
 * the DATA dirs the current copy names (namedDataDirs), resolved as dataNorm is, with whether each exists; read only for
 * a shared group. A file without this plugin's marker is never written over. A copy whose sha256 no longer matches its
 * body was edited, so it is backed up before it is replaced.
 */
export async function decideRule(input: {
  config: SetupConfig
  want: Uint8Array
  cur: Uint8Array | null
  shared: boolean
  semver: Semver
  dataNorm: string
  named: readonly { path: string; exists: boolean }[]
}): Promise<RuleDecision> {
  const { cur } = input
  if (cur === null) return { action: 'write', backup: false }
  if (sameBytes(cur, input.want)) return { action: 'unchanged' }
  const own = parseRuleMarker(input.config, cur)
  if (own === null) return { action: 'refused', why: `same-named file without a ${input.config.plugin} marker, left untouched`, sha: await sha256Hex(cur) }
  if (input.shared) {
    const sv = parseSemver(own.version)
    const older = sv === null || cmpSemver(sv, input.semver) < 0
    const namesOurs = input.named.length === 0 || input.named.some((d) => d.path === input.dataNorm)
    const gone = input.named.some((d) => !d.exists)
    if (!older && !namesOurs && !gone) return { action: 'left', why: `version ${own.version} names another existing DATA dir` }
  }
  const untouched = own.hash !== null && (await sha256Hex(own.body)) === own.hash
  return { action: 'write', backup: !untouched }
}

/** The refusals not shown before: each is shown once per (file, bytes), since a session start comes at every /clear too. */
export const freshRefusals = (keys: readonly string[], seen: readonly string[]): string[] => keys.filter((k) => !seen.includes(k))

// ---------------------------------------------------------------------------------------------------------------------
// shims

export const shimMarker = (config: SetupConfig): string => `# ${config.plugin}:data-bin-shim`
const BAKED_ROOT = '# baked-root='
const shq = (s: string): string => `'${s.split("'").join("'\\''")}'`

/**
 * DATA/<dir>/<name>: a frozen path to <root>/<from>/<name>. WHY: the launchers sit under the versioned plugin cache dir,
 * which moves on every update, and an agent needs a path that stays. The shim bakes the resolved root and fails at once
 * when the launcher is gone. Export the DATA dir only for launchers that opt in via dataDirEnv (not by default, since
 * not all launchers need it; never CLAUDE_PLUGIN_DATA, which the harness sets per plugin).
 */
export function shimText(config: SetupConfig, os: string, input: { root: string; name: string; version: string; data: string }): string {
  const launcher = joinPath(os, joinPath(os, input.root, config.shims.from), input.name)
  return [
    '#!/usr/bin/env bash',
    `${shimMarker(config)} version=${input.version}`,
    `${BAKED_ROOT}${JSON.stringify(input.root)}`,
    `# Frozen path to the ${input.name} launcher of ${config.plugin}, rewritten by the ${MOD} mod at session start; do not edit.`,
    `launcher=${shq(launcher)}`,
    ...(config.shims.dataDirEnv === undefined ? [] : [`export ${config.shims.dataDirEnv}=${shq(input.data)}`]),
    'if [ ! -f "$launcher" ] || [ ! -x "$launcher" ]; then',
    `  printf '%s\\n' "${config.plugin}: $launcher is missing (the plugin was updated or removed); start a new Claude Code session to refresh this shim" >&2`,
    '  exit 2',
    'fi',
    'exec "$launcher" "$@"',
    '',
  ].join('\n')
}

export type ParsedShim = { version: string | null; root: string | null }

/** This plugin's shim marker in the first five lines, with its version and baked root; null for any other file. */
export function parseShim(config: SetupConfig, bytes: Uint8Array): ParsedShim | null {
  const lines = fromUtf8(bytes.subarray(0, 8192)).split(/\r?\n/).slice(0, 5)
  const marker = shimMarker(config)
  const m = lines.find((l) => l === marker || l.startsWith(`${marker} `))
  if (m === undefined) return null
  const v = / version=(\S+)/.exec(m)
  let root: unknown = null
  const r = lines.find((l) => l.startsWith(BAKED_ROOT))
  if (r !== undefined) {
    try {
      root = JSON.parse(r.slice(BAKED_ROOT.length))
    } catch {
      root = null // unreadable: the shim counts as pointing at a root that is gone
    }
  }
  return { version: v?.[1] ?? null, root: typeof root === 'string' ? root : null }
}

/** The tools that get a shim: the executable regular files of <from>/, dot files excepted, sorted (installShims). */
export function shimTools(entries: readonly { name: string; isFile: boolean; executable: boolean }[]): string[] {
  return entries.filter((e) => !e.name.startsWith('.') && e.isFile && e.executable).map((e) => e.name).sort()
}

/** What the shim folder holds under a name: nothing, something that is not a regular file, or a file with its bytes and mode. */
export type Existing = { kind: 'missing' } | { kind: 'other' } | { kind: 'file'; bytes: Uint8Array; mode: number }

function judge(shim: ParsedShim, rootExists: boolean, semver: Semver): { newer: boolean; older: boolean; gone: boolean } {
  const sv = shim.version === null ? null : parseSemver(shim.version)
  return { newer: sv !== null && cmpSemver(sv, semver) > 0, older: sv === null || cmpSemver(sv, semver) < 0, gone: shim.root === null || !rootExists }
}

export type ShimDecision = { action: 'write' } | { action: 'unchanged' } | { action: 'left'; why: string }

/**
 * The shim of a tool of this copy (installShims). parsed: parseShim of the file there; rootExists: whether its baked
 * root exists. WHY the downgrade guard: every /clear starts a session again, so a session started before a plugin update
 * would point the shim back at the old cache dir, which Claude Code later deletes. A shim is rewritten only when this
 * version is newer, its root is gone, or it is the same version at the same root (a repair); a file without the
 * marker is never touched.
 */
export function decideShim(input: { want: Uint8Array; cur: Existing; parsed: ParsedShim | null; rootExists: boolean; realRoot: string; semver: Semver }): ShimDecision {
  const { cur, parsed } = input
  if (cur.kind === 'missing') return { action: 'write' }
  if (cur.kind === 'other') return { action: 'left', why: 'not a regular file' }
  if (parsed === null) return { action: 'left', why: 'no shim marker' }
  if (sameBytes(cur.bytes, input.want) && (cur.mode & 0o777) === 0o755) return { action: 'unchanged' }
  const j = judge(parsed, input.rootExists, input.semver)
  const same = !j.older && !j.newer && parsed.root === input.realRoot
  if (!j.gone && !same && !j.older) return { action: 'left', why: `version ${parsed.version} at another existing root` }
  return { action: 'write' }
}

/** A name in the shim folder that is no tool of this copy: a marked shim goes, unless a newer version whose root still exists wrote it. */
export function decideStale(input: { cur: Existing; parsed: ParsedShim | null; rootExists: boolean; semver: Semver }): { action: 'skip' } | { action: 'remove' } | { action: 'left'; why: string } {
  const { cur, parsed } = input
  if (cur.kind === 'missing') return { action: 'skip' }
  if (parsed === null) return { action: 'left', why: cur.kind === 'file' ? 'no shim marker' : 'not a regular file' }
  const j = judge(parsed, input.rootExists, input.semver)
  if (j.newer && !j.gone) return { action: 'left', why: `stale here but written by newer version ${parsed.version}` }
  return { action: 'remove' }
}

/**
 * The shim folder, or why no shim may be written: DATA is not known, or the folder lies in the plugin's own <from>/,
 * where a shim would replace the launcher it points at.
 */
export function shimDir(config: SetupConfig, os: string, root: string, data: string | null): { ok: true; dir: string } | { ok: false; line: string } {
  if (data === null) return { ok: false, line: noDataLine(config) }
  const dir = joinPath(os, data, config.shims.dir)
  const from = joinPath(os, root, config.shims.from)
  const sep = os === 'win32' ? '\\' : '/'
  if (dir === from || dir.startsWith(`${from}${sep}`)) return { ok: false, line: `${config.plugin} setup: the shim folder ${dir} lies in the plugin's ${config.shims.from}/, so no tool shim was written` }
  return { ok: true, dir }
}

// ---------------------------------------------------------------------------------------------------------------------
// path (TRDD-20HF9816, GitHub issue 53)
//
// WHY: a bare trddgrep, prrdgrep or specgrep runs the first copy on PATH, and on a machine with the AI Maestro launcher in
// ~/.local/bin that copy is not this plugin's, so the bare names answer differently from the tools the rules describe.
// With the shim folder first on PATH they run this plugin's tools. Proven on Claude Code 2.1.354 (2026-12-25) in one-shot
// sessions: a PATH set with $.env.set at session.start, and one set 4 s later from a timer, both reach the Bash calls
// that follow.

/** What the shims function leaves for the path function: the folder it keeps the shims in, and the tools of this copy without a shim of it there. */
export type ShimsDone = { dir: string; without: string[] }

/** What the path function does: put the shim folder first on PATH (set, with the new value), or nothing, with its outcome and why. */
export type PathDecision = { action: 'set'; path: string } | { action: 'none'; outcome: 'skip' | 'none'; why: string }

/**
 * Whether the path function puts the shim folder first on PATH. shims: whether the shims function is switched on; done:
 * what it left, null when it stopped before it had checked the shim of every tool; harness: whether AIM_AGENT_NAME is
 * set; path: PATH as it is now. WHY the folder comes from done and is not derived again: a folder the shims function did
 * not fill would put a stale or foreign file before the copies PATH finds now. WHY nothing when any tool lacks its shim:
 * its bare name would then run whatever stands in the folder under that name. WHY nothing on win32: the shims are bash
 * files. WHY nothing in a session of the AI Maestro harness: its own launcher must keep answering there.
 */
export function pathDecision(input: { os: string; data: string | null; shims: boolean; done: ShimsDone | null; harness: boolean; path: string }): PathDecision {
  const none = (outcome: 'skip' | 'none', why: string): PathDecision => ({ action: 'none', outcome, why })
  if (input.os === 'win32') return none('skip', 'the shims are bash files, which Windows does not run by their bare name')
  if (input.data === null) return none('skip', 'the plugin data folder is not known')
  if (!input.shims) return none('skip', 'the shims function is switched off')
  if (input.done === null) return none('skip', 'the shims function stopped before it had checked the shim of every tool')
  const { dir, without } = input.done
  if (without.length > 0) return none('skip', `the shims function left ${without.join(', ')} without a shim of this copy in ${dir}`)
  if (input.harness) return none('skip', 'AIM_AGENT_NAME is set: in a session of the AI Maestro harness its own launcher must keep answering the bare names')
  // WHY nothing when PATH is empty or not set (TRDD-20HF9816): the folder would be its only entry, in place of the default
  // search path an unset PATH gives. The shims start with #!/usr/bin/env bash, which then finds no bash (measured on macOS
  // 2026-12-26: "env: bash: No such file or directory"), so the bare names and every other command would fail.
  if (input.path === '') return none('skip', 'PATH is empty or not set, and a PATH of the shim folder alone would leave out bash, which the shims start with, and every other command')
  // WHY only the first entry counts: once the folder is first nothing is written, so a /clear or a resume adds nothing.
  if (pathDirs(input.os, input.path)[0] === dir) return none('none', `${dir} is already the first entry of PATH`)
  return { action: 'set', path: pathWith(input.os, dir, input.path) }
}

// ---------------------------------------------------------------------------------------------------------------------
// shims and rules together (increment 5c): the lock, the Node scripts and the reports
//
// WHY Node scripts: $.fs reads, lists, stats and writes text, and nothing more. It has no rename, unlink, chmod or
// exclusive create, and its stat and list carry no mode. So each step of scripts/install-rules.mjs that needs one of
// those runs as `node -e <script> <args>`: the lock, the atomic write (a temp file, its mode, a rename), the backup made
// only under a free name, the removal of a stale shim, and the look at the two shim folders with their modes. Each
// script is install-rules.mjs's own code for that step. The Node is one of at least RULES_NODE_MIN, found as
// install-rules.sh found it (pick_node 18, no upper bound: the scripts load no native module).

/**
 * The DATA names of the lock and of the record of the refusals already shown, as install-rules.mjs names them. WHY the
 * same names and the same lock format: during an update an older copy of the plugin on the same DATA still runs
 * install-rules.mjs at session start, and the two must keep out of each other's writes.
 */
export const RULES_LOCK = '.rules-install.lock'
export const RULES_NOTICES = '.rules-install-notices.json'
/**
 * install-rules.mjs LOCK_STALE_MS: a lock older than this is broken even when its pid looks alive (a pid can be reused).
 * WHY 120 s still holds now that the mod keeps the lock under the pid of a live session (TRDD-KG4HBYTK): install-rules.mjs
 * set 120 s as 6 times the 20 s timeout its SessionStart hook had, and a run of the mod has no overall timeout (the 10 s
 * hook budget of Claude Code leaves out the time inside $.process.run, mods-doc-mods-reference "Limits"; each script has
 * its own 15 s, SCRIPT_TIMEOUT_MS of rules-io.ts). Measured 2026-11-28 on a first start (3 shims and 6 rules written,
 * the most work this plugin does, 13 scripts under the lock), from the take of the lock to its release: 1.1 to 2.4 s on
 * an idle Mac with 14 cores, 3.8 s with 28 busy loops and 5.7 s with 56 (the slowest script 0.6 s). A run passes 120 s
 * only when its scripts crawl to near their 15 s timeout. Then the lock is broken while the run holds it, which is safe:
 * GUARD makes that run change nothing after its current script, and the session that broke it does the work. Refreshing
 * startedAt during the run would instead keep every other session out of a run that crawls, and add writes to the lock
 * file that no measured run needs. An older copy of the plugin breaks at its own 120 s whatever this says, and GUARD
 * keeps this run out of its writes the same way.
 */
export const RULES_LOCK_STALE_MS = 120_000
/**
 * pick_node 18 of install-rules.sh: the lowest Node major the scripts run on; there is no highest. Verified on Node
 * 18.20.8, 20.5.1, 22 and 26 (tests/plugin-setup-scripts.test.mjs with PLUGIN_SETUP_SCRIPT_NODE, 2026-11-28); an earlier
 * 18.x is not tested.
 */
export const RULES_NODE_MIN = 18
/** The exit of a script that changes a file: the lock no longer holds this session's token; the file changed after it was read. */
export const LOCK_LOST = 4
export const FILE_CHANGED = 5

// What every script shares: the lock as install-rules.mjs reads it (readLock, removeQuiet), and the answer, one JSON
// object on stdout with exit 0, or the reason alone on stderr with a non-zero exit.
const SCRIPT_LIB = [
  'const fs = require("fs"), path = require("path"), crypto = require("crypto")',
  'const notes = []',
  'const answer = (o) => { process.stdout.write(JSON.stringify(o)); process.exit(0) }',
  'const fail = (code, text) => { process.stderr.write(String(text)); process.exit(code) }',
  'const sha = (b) => crypto.createHash("sha256").update(b).digest("hex")',
  'const uniq = () => process.pid + "-" + crypto.randomBytes(4).toString("hex")',
  'function readLock(file) {',
  '  let raw = ""',
  '  try { raw = fs.readFileSync(file, "utf8") } catch (e) { if (e.code === "ENOENT") return null }',
  '  let mtime = NaN',
  '  try { mtime = fs.statSync(file).mtimeMs } catch (e) { if (e.code === "ENOENT") return null }',
  '  let j = null',
  '  try { j = JSON.parse(raw) } catch { j = null }',
  '  const ok = j !== null && typeof j === "object"',
  '  const started = ok ? Number(j.startedAt) : NaN',
  '  return { raw, token: ok && typeof j.token === "string" ? j.token : null, pid: ok ? j.pid : undefined, startedAt: Number.isFinite(started) ? started : mtime }',
  '}',
  'function removeQuiet(file) {',
  '  try { if (fs.statSync(file).isDirectory()) fs.rmdirSync(file); else fs.unlinkSync(file) } catch (e) { if (e.code !== "ENOENT") notes.push("could not remove " + file + " (" + (e.code || e.message) + ")") }',
  '}',
]

// WHY every script that changes a file checks the lock, and safety is not left to the stale age: a session whose lock
// was broken as stale (a laptop asleep outlives any age) and taken by another session replaces or removes nothing after
// that. It checks once at its start and again right before the rename or the unlink that changes the file, since a
// backup and a temp file come between: what is left is the time between that last check and the one call after it.
// WHY the backup stays before the last check (TRDD-P0F9IGRW change C, item 7): moved after it, the backup would widen
// that window to two calls. So a session that loses the lock between its first check and its last may leave the backup
// it made (<name>.bak-<local time>, a copy of the file's own bytes, which is still in place); the temp file is removed.
// An older copy of the plugin running install-rules.mjs checks no token: it keeps out of a lock that is held, but once
// it breaks one as stale (pid gone, or older than RULES_LOCK_STALE_MS) its writes are not checked.
const GUARD = [
  'const [lock, token] = process.argv.slice(1, 3)',
  'const holds = () => { const h = readLock(lock); return h !== null && h.token === token }',
  'const lost = "the lock " + lock + " no longer holds the token of this session"',
  `if (!holds()) fail(${LOCK_LOST}, lost)`,
]

/**
 * Takes the lock (install-rules.mjs acquireLock). Args: lock, pid, staleMs. The lock is a FILE made with flag wx that
 * holds { pid, startedAt, token }. pid is the Claude Code process of the session (CLAUDE_PID of the hook env), or absent
 * when unknown, and never this script's own: the script has exited before the first write, so a lock with its pid would
 * look dead to every other session and be broken at once. A lock whose pid is not running, or older than staleMs, is
 * stale; it is broken by a rename, and put back when it changed meanwhile. Never waits: every session would do the same
 * work. Answers { token, notes }, token null when another session holds the lock. Two sessions breaking one stale lock
 * at once can both answer with a token (one renames the lock the other just took, and the put-back finds the path taken
 * already; install-rules.mjs breaks the lock the same way). That is why GUARD checks the token in the file before every
 * change: only the session whose token the file holds can write.
 */
export const LOCK_TAKE = [
  ...SCRIPT_LIB,
  'const [lock, pidArg, staleArg] = process.argv.slice(1)',
  'const pid = /^[1-9][0-9]*$/.test(pidArg) ? Number(pidArg) : undefined',
  'const token = crypto.randomBytes(16).toString("hex")',
  'const done = (held) => answer({ token: held ? token : null, notes })',
  'function pidAlive(p) {',
  '  if (!Number.isInteger(p) || p <= 0) return null',
  '  try { process.kill(p, 0); return true } catch (e) { return e.code !== "ESRCH" }',
  '}',
  'const create = () => {',
  '  try { fs.writeFileSync(lock, JSON.stringify({ pid, startedAt: Date.now(), token }), { flag: "wx" }); return true } catch (e) {',
  '    if (e.code !== "EEXIST") notes.push("could not create " + lock + " (" + (e.code || e.message) + ")")',
  '    return false',
  '  }',
  '}',
  'if (create()) done(true)',
  'const h = readLock(lock)',
  'if (h) {',
  '  const alive = pidAlive(h.pid)',
  '  const age = Date.now() - h.startedAt',
  '  const stale = alive === false || (Number.isFinite(age) && age > Number(staleArg))',
  '  if (!stale) { notes.push("another session holds " + lock + " (pid " + (h.pid ?? "unknown") + "); skipped this session"); done(false) }',
  '  const moved = lock + ".stale-" + uniq()',
  '  let renamed = false',
  '  try { fs.renameSync(lock, moved); renamed = true } catch (e) {',
  '    if (e.code !== "ENOENT") { notes.push("could not break the stale " + lock + " (" + (e.code || e.message) + "); skipped this session"); done(false) }',
  '  }',
  '  if (renamed) {',
  '    const again = readLock(moved)',
  '    if (!again || again.token !== h.token || again.raw !== h.raw) {',
  '      try { fs.linkSync(moved, lock) } catch (e) { if (e.code !== "EEXIST") notes.push("could not put back " + lock + " (" + (e.code || e.message) + ")") }',
  '      removeQuiet(moved)',
  '      notes.push(lock + " changed while a stale lock was being broken; skipped this session")',
  '      done(false)',
  '    }',
  '    removeQuiet(moved)',
  '    notes.push("broke a stale " + lock + " (pid " + (h.pid ?? "unknown") + ", " + (alive === false ? "not running" : Math.round(age / 1000) + " s old") + ")")',
  '  }',
  '}',
  'if (create()) done(true)',
  'notes.push("another session took " + lock + " first; skipped this session")',
  'done(false)',
].join('\n')

/** Frees the lock (install-rules.mjs releaseLock). Args: lock, token. Only while it holds this token: a lock broken as stale and taken again is another session's. Answers { notes }. */
export const LOCK_FREE = [
  ...SCRIPT_LIB,
  'const [lock, token] = process.argv.slice(1)',
  'const h = readLock(lock)',
  'if (!h) notes.push(lock + " was already gone at release")',
  'else if (h.token !== token) notes.push(lock + " holds another session token at release; left in place")',
  'else removeQuiet(lock)',
  'answer({ notes })',
].join('\n')

// ---------------------------------------------------------------------------------------------------------------------
// deps: the install lock and the step runner (TRDD-F4POR8CA)
//
// The lock stays the empty folder <DATA>/<deps.lock.dir> made by an atomic mkdir, run as a Node script since $.fs has
// no mkdir and no rmdir. WHY that folder: the retired scripts/ensure-deps.sh, which an older copy of the plugin on the
// same DATA still runs, takes the same folder, so the two keep out of each other. Its owner record is the file
// <lock>.owner beside it: { pid, token, startedAt, folder, step }. pid is the Claude Code process of the session
// (CLAUDE_PID of the hook env, absent when unknown); step is the pid of the step runner (DEPS_STEP_RUN) once a step has
// started; folder is the identity of the lock folder the record belongs to (device, inode, birth and modification time
// of one stat).
// WHY beside the folder and not inside it: ensure-deps.sh breaks a lock older than 10 minutes with rmdir and goes round
// its loop again with no sleep. A file inside the folder makes that rmdir fail every time, so the script spins
// (measured 2026-11-28 on a scratch DATA: 89 mkdir in 3 s, where a script that waits makes about 3; trace not kept; the
// cause is the lock loop of scripts/ensure-deps.sh at b22ef11: rmdir fails on a non-empty folder, and continue skips the
// sleep) until its SessionStart hook times out, after 600 s for a hook with no timeout, as the one of b22ef11 has.
// Beside it, the folder stays empty and the script breaks it as before.
// WHY the folder identity: a record outlives its folder when the old script breaks the lock and makes its own; that
// record then names another folder and is not read as the owner of this one, which is judged by its age alone.
// WHY a lock is broken at once only when its session and its step are both gone: the step of a session killed with
// SIGKILL runs on to its end (measured 2026-11-28 on Claude Code 2.1.332, run K1), while SIGTERM, /exit and a closed
// terminal ended the step within 3 s (runs K2 to K4). So the runner's pid, alive as long as its step, stands for the
// step, and an orphaned npm ci keeps the lock until it ends. Any other lock is broken once it is older than staleMs (a
// pid can be reused), as ensure-deps.sh broke one.

const DEPS_LOCK_LIB = [
  'const fs = require("fs"), crypto = require("crypto")',
  'const notes = []',
  'const fail = (code, text) => { process.stderr.write(String(text)); process.exit(code) }',
  'const ownerOf = (lock) => lock + ".owner"',
  'function folderId(lock) {',
  '  let s',
  '  try { s = fs.statSync(lock, { bigint: true }) } catch (e) { if (e.code === "ENOENT") return null; throw e }',
  '  return [s.dev, s.ino, s.birthtimeNs, s.mtimeNs].join(":")',
  '}',
  'function readOwner(lock) {',
  '  let j = null',
  '  try { j = JSON.parse(fs.readFileSync(ownerOf(lock), "utf8")) } catch { return null }',
  '  return j !== null && typeof j === "object" ? j : null',
  '}',
  'function writeOwner(lock, o) {',
  '  const tmp = ownerOf(lock) + "." + process.pid + "-" + crypto.randomBytes(4).toString("hex")',
  '  try { fs.writeFileSync(tmp, JSON.stringify(o), { flag: "wx" }); fs.renameSync(tmp, ownerOf(lock)) } catch (e) {',
  '    try { fs.unlinkSync(tmp) } catch { /* never made */ }',
  '    throw e',
  '  }',
  '}',
  'function alive(p) {',
  '  if (!Number.isInteger(p) || p <= 0) return null',
  '  try { process.kill(p, 0); return true } catch (e) { return e.code !== "ESRCH" }',
  '}',
]

/**
 * Takes the install lock. Args: lock, pid (CLAUDE_PID, or "" when unknown), staleMs. Never waits: runDeps polls. It makes
 * the folder and writes the record; when the folder is there, it breaks it if it is stale (the section above says when)
 * and makes it once more, or answers no token. The folder is looked at again right before the rmdir, so a lock another
 * session made meanwhile is not broken: what is left is the time between that look and the rmdir. Answers
 * { token, notes }, token null when another session holds the lock; exits 1 with the reason alone on stderr when the
 * folder or the record cannot be made, looked at or removed.
 */
export const DEPS_LOCK_TAKE = [
  ...DEPS_LOCK_LIB,
  'const [lock, pidArg, staleArg] = process.argv.slice(1)',
  'const pid = /^[1-9][0-9]*$/.test(pidArg) ? Number(pidArg) : undefined',
  'const answer = (token) => { process.stdout.write(JSON.stringify({ token, notes })); process.exit(0) }',
  'const look = () => { try { return folderId(lock) } catch (e) { fail(1, e.message) } }',
  'function make() {',
  '  try { fs.mkdirSync(lock) } catch (e) { if (e.code === "EEXIST") return; fail(1, e.message) }',
  '  const token = crypto.randomBytes(16).toString("hex")',
  '  try { writeOwner(lock, { pid, token, startedAt: Date.now(), folder: folderId(lock) }) } catch (e) {',
  '    try { fs.rmdirSync(lock) } catch { /* left to the age rule */ }',
  '    fail(1, "the owner record " + ownerOf(lock) + " could not be written (" + e.message + ")")',
  '  }',
  '  answer(token)',
  '}',
  'make()',
  'const id = look()',
  'if (id === null) { make(); answer(null) }',
  'let age = 0',
  'try { age = Date.now() - fs.statSync(lock).mtimeMs } catch (e) { if (e.code === "ENOENT") { make(); answer(null) } fail(1, e.message) }',
  'const o = readOwner(lock)',
  'const mine = o !== null && o.folder === id',
  'let why = null',
  'if (mine && alive(o.pid) === false && alive(o.step) !== true) why = "pid " + o.pid + " and its step are not running"',
  'else if (age > Number(staleArg)) why = (mine ? "pid " + (o.pid ?? "unknown") : "no owner record of this folder") + ", " + Math.round(age / 1000) + " s old"',
  'if (why === null) answer(null)',
  'if (look() !== id) answer(null)',
  'try { fs.rmdirSync(lock) } catch (e) { if (e.code !== "ENOENT") fail(1, "the stale lock could not be removed (" + e.message + ")") }',
  'notes.push("broke a stale " + lock + " (" + why + ")")',
  'make()',
  'answer(null)',
].join('\n')

/**
 * Frees the install lock. Args: lock, token. Only while the record holds this token and names the folder there: a lock
 * broken as stale and made again is another session's, and is left. The record goes first: removed after the folder, it
 * could be the record a session that took the lock in between had just written. Answers { notes }; exits 1 with the
 * reason alone on stderr when the record or the folder cannot be removed.
 */
export const DEPS_LOCK_FREE = [
  ...DEPS_LOCK_LIB,
  'const [lock, token] = process.argv.slice(1)',
  'const done = () => { process.stdout.write(JSON.stringify({ notes })); process.exit(0) }',
  'let id = null',
  'try { id = folderId(lock) } catch (e) { fail(1, e.message) }',
  'if (id === null) { notes.push(lock + " was already gone at release"); done() }',
  'const o = readOwner(lock)',
  'if (o === null || o.token !== token || o.folder !== id) { notes.push(lock + " holds no record of this session at release; left in place"); done() }',
  'try { fs.unlinkSync(ownerOf(lock)) } catch (e) { if (e.code !== "ENOENT") fail(1, "the owner record " + ownerOf(lock) + " could not be removed (" + e.message + ")") }',
  'try { if (folderId(lock) === id) fs.rmdirSync(lock) } catch (e) { if (e.code !== "ENOENT") fail(1, e.message) }',
  'done()',
].join('\n')

/**
 * The runner of each deps step. Args: lock, token, then the step's argv; it runs in the step's cwd with the step's env.
 * It checks that the record still holds this session's token and names the folder there (else it exits LOCK_LOST with
 * depsLostText alone on stderr and runs nothing), writes its own pid into the record as step, starts the step with its
 * own stdio, passes SIGTERM, SIGINT and SIGHUP on to it, and exits with the step's code, or 128 + n when signal n ended
 * the step. WHY a runner (TRDD-F4POR8CA): the step of a session killed with SIGKILL runs on (run K1), and the mod does not
 * know a step's pid before $.process.run returns; the runner's pid, alive as long as its step, keeps the lock from being
 * broken at once while an orphaned npm ci still writes into node_modules. WHY the signals are passed on: the host ends a
 * step with SIGTERM at /exit, at its own SIGTERM and when the step reaches the timeoutMs of $.process.run, and a closed
 * terminal sends SIGHUP (runs K2s to K4s, and run T1 of change E: the step got SIGTERM at the timeout and did not run
 * on), so the runner must end its step as the host would have ended it. Not covered: a runner killed with SIGKILL while
 * its step runs on, and a step that ignores SIGTERM; no run did either.
 */
export const DEPS_STEP_RUN = [
  ...DEPS_LOCK_LIB,
  'const { spawn } = require("child_process"), os = require("os")',
  'const [lock, token, cmd, ...args] = process.argv.slice(1)',
  'let id = null',
  'try { id = folderId(lock) } catch (e) { fail(1, e.message) }',
  'const o = readOwner(lock)',
  `if (id === null || o === null || o.token !== token || o.folder !== id) fail(${LOCK_LOST}, "the install lock " + lock + " no longer holds the token of this session")`,
  'try { writeOwner(lock, { ...o, step: process.pid }) } catch (e) { fail(1, "the owner record " + ownerOf(lock) + " could not be written (" + e.message + ")") }',
  'const child = spawn(cmd, args, { stdio: "inherit" })',
  'for (const s of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(s, () => { try { child.kill(s) } catch { /* already gone */ } })',
  'child.on("error", (e) => fail(1, e.message))',
  'child.on("exit", (code, signal) => process.exit(code !== null ? code : 128 + (os.constants.signals[signal] || 0)))',
].join('\n')

/** What DEPS_STEP_RUN writes on stderr, alone, with exit LOCK_LOST, when the lock no longer holds this session's token. */
export const depsLostText = (lock: string): string => `the install lock ${lock} no longer holds the token of this session`

/**
 * The two shim folders as installShims looks at them. Args: from (the plugin's <shims.from>/) and to (DATA/<shims.dir>/).
 * An entry of from by what it leads to (stat: a linked tool counts), an entry of to as it is itself (lstat: a link there
 * is never written through). Answers { from, to }, each [] when the folder is missing, { error } when it cannot be
 * listed, else [{ name, file, mode }] sorted by name (mode & 0o777), or { name, code, error } for an entry it cannot see.
 */
export const SHIM_FOLDERS = [
  'const fs = require("fs"), path = require("path")',
  'const entries = (dir, follow) => {',
  '  let names',
  '  try { names = fs.readdirSync(dir).sort() } catch (e) { return e.code === "ENOENT" ? [] : { error: e.message } }',
  '  return names.map((name) => {',
  '    try { const st = (follow ? fs.statSync : fs.lstatSync)(path.join(dir, name)); return { name, file: st.isFile(), mode: st.mode & 0o777 } } catch (e) { return { name, code: e.code || "", error: e.message } }',
  '  })',
  '}',
  'process.stdout.write(JSON.stringify({ from: entries(process.argv[1], true), to: entries(process.argv[2], false) }))',
].join('\n')

/**
 * Writes a file as install-rules.mjs did (atomicWrite: a temp file beside it made with flag wx, its mode set before the
 * rename, then the rename), after a backup when asked (backupFile: <name>.bak-<local time> made with flag wx, skipped when
 * a <name>.bak* already holds these bytes, read back before the file is replaced). Args: lock, token, file, mode (octal,
 * or "" for the default), expect (the sha256 of the bytes the decision read, "-" for no file, "*" for any), backup ("1"
 * or "0"); the new content on stdin. WHY expect: the decision and this write are two processes apart, so a file changed
 * between them (an edit saved meanwhile) is left as it is and decided again at the next session start. Answers
 * { backup }: null, or { path, deduped }.
 */
export const FILE_REPLACE = [
  ...SCRIPT_LIB,
  ...GUARD,
  'const [file, mode, expect, wantBackup] = process.argv.slice(3)',
  'function localStamp(d = new Date()) {',
  '  const p = (n) => String(n).padStart(2, "0")',
  '  const off = -d.getTimezoneOffset()',
  '  const sign = off >= 0 ? "+" : "-"',
  '  const a = Math.abs(off)',
  '  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "_" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + sign + p(Math.floor(a / 60)) + p(a % 60)',
  '}',
  'function backupFile(target, cur) {',
  '  const dir = path.dirname(target)',
  '  const name = path.basename(target)',
  '  for (const e of fs.readdirSync(dir)) {',
  '    if (!e.startsWith(name + ".bak")) continue',
  '    const p = path.join(dir, e)',
  '    try { if (fs.statSync(p).isFile() && fs.readFileSync(p).equals(cur)) return { path: p, deduped: true } } catch { continue }',
  '  }',
  '  const base = path.join(dir, name + ".bak-" + localStamp())',
  '  for (let n = 1; n < 100; n++) {',
  '    const p = n === 1 ? base : base + "-" + n',
  '    try { fs.writeFileSync(p, cur, { flag: "wx" }) } catch (e) { if (e.code === "EEXIST") continue; throw e }',
  '    if (!fs.readFileSync(p).equals(cur)) throw new Error("backup " + p + " does not read back identical")',
  '    return { path: p, deduped: false }',
  '  }',
  '  throw new Error("no free backup name for " + target)',
  '}',
  'try {',
  '  let cur = null',
  '  try { cur = fs.readFileSync(file) } catch (e) { if (e.code !== "ENOENT") throw e }',
  `  if (expect !== "*" && (cur === null ? "-" : sha(cur)) !== expect) fail(${FILE_CHANGED}, file + " changed after it was read; left as it is")`,
  '  const backup = wantBackup === "1" && cur !== null ? backupFile(file, cur) : null',
  '  const want = fs.readFileSync(0)',
  '  fs.mkdirSync(path.dirname(file), { recursive: true })',
  '  const tmp = file + ".tmp-" + uniq()',
  '  fs.writeFileSync(tmp, want, { flag: "wx" })',
  '  try {',
  '    if (mode !== "") fs.chmodSync(tmp, parseInt(mode, 8))',
  `    if (!holds()) { fs.unlinkSync(tmp); fail(${LOCK_LOST}, lost) }`,
  '    fs.renameSync(tmp, file)',
  '  } catch (e) {',
  '    try { fs.unlinkSync(tmp) } catch { /* already gone */ }',
  '    throw e',
  '  }',
  '  answer({ backup })',
  '} catch (e) { fail(1, e.message) }',
].join('\n')

/** Removes a stale shim (installShims: unlinkSync). Args: lock, token, file, expect (the sha256 of the bytes the decision read). A file already gone counts as removed. Answers {}. */
export const FILE_REMOVE = [
  ...SCRIPT_LIB,
  ...GUARD,
  'const [file, expect] = process.argv.slice(3)',
  'try {',
  '  let cur = null',
  '  try { cur = fs.readFileSync(file) } catch (e) { if (e.code !== "ENOENT") throw e }',
  '  if (cur === null) answer({})',
  `  if (sha(cur) !== expect) fail(${FILE_CHANGED}, file + " changed after it was read; left as it is")`,
  `  if (!holds()) fail(${LOCK_LOST}, lost)`,
  '  fs.unlinkSync(file)',
  '  answer({})',
  '} catch (e) { fail(1, e.message) }',
].join('\n')

/** What one file of the shims or the rules came to, as installShims and installOne of install-rules.mjs answered it. */
export type FileResult =
  | { action: 'written'; file: string; backup: { path: string; deduped: boolean } | null }
  | { action: 'unchanged' | 'removed'; file: string }
  | { action: 'left' | 'error'; file: string; why: string }
  | { action: 'refused'; file: string; why: string; sha: string }

/** The last segment of a path, as path.basename gives it. */
export const baseOf = (os: string, p: string): string => p.slice(Math.max(p.lastIndexOf('/'), os === 'win32' ? p.lastIndexOf('\\') : -1) + 1)

/** The line when the shims and the rules stop before any file is looked at. */
export const filesStopLine = (config: SetupConfig, why: string): string => `${config.plugin} setup: ${why}, so no rule, reference or tool shim was installed or updated`

/** The line when the lock was taken by another session before the rules: they are left to that session. */
export const lockLostLine = (config: SetupConfig, lock: string): string => `${config.plugin} setup: the lock ${lock} no longer held the token of this session, so the rules were left to the session that holds it`

/** What a look the shims and rules cannot read past leaves undone: they stop there (lookLine says which path and why). */
export const FILES_STOPPED = 'the shims and rules stopped there'

/**
 * A stat answer with { resolve: true } that the host held back: kind other, a link, size 0, mtime 0 and no realPath, as
 * the types of $.fs.stat describe it ("a look the rules refused or not held is unknown, not missing"). A link that leads
 * nowhere answers kind other with its own size and mtime (measured 2026-11-28). Not seen on this host: a Read deny rule
 * of the settings does not reach $.fs.
 */
export const isHeldBack = (s: { kind: string; size: number; mtimeMs: number; isLink: boolean; realPath?: string }): boolean =>
  s.kind === 'other' && s.isLink && s.size === 0 && s.mtimeMs === 0 && s.realPath === undefined

/** The line when the record of refusals cannot be read for a reason other than its absence: every refusal is shown again. */
export const recordReadLine = (config: SetupConfig, record: string, why: string): string =>
  `${config.plugin} setup: the record of refusals ${record} could not be read (${why}), so every refusal was shown again and the record was not updated`

/** The detail line when the record of refusals was not written: the same refusals are shown once more next time. */
export const recordWriteLine = (record: string, why: string): string => `the record of refusals ${record} was not written (${why})`

/** A refusal is shown to the person once per file and bytes (install-rules.mjs): this is its key in the record of those shown. */
export const refusalKey = (r: { file: string; sha: string }): string => `${r.file}:${r.sha}`

/** The text of the record of the refusals shown, as install-rules.mjs writes it. */
export const noticesText = (keys: readonly string[]): string => `${JSON.stringify({ refusals: keys })}\n`

/** The keys the record holds; none when it is missing or cannot be read, as for install-rules.mjs on its first run. */
export function noticesSeen(text: string | null): string[] {
  if (text === null) return []
  try {
    const j: unknown = JSON.parse(text)
    const r = isRecord(j) ? j.refusals : undefined
    return Array.isArray(r) ? r.filter((k): k is string => typeof k === 'string') : []
  } catch {
    return []
  }
}

/**
 * The shims' part of the installer's report (shimReport of install-rules.mjs). lines, for the person: each error, at
 * every session start, since a broken frozen path is worth repeating. detail, for the debug log: one line of what was
 * written, removed, left or failed, and nothing when every shim was current, so a quiet session start stays quiet.
 */
export function shimReport(config: SetupConfig, os: string, results: readonly FileResult[], binDir: string): { lines: string[]; detail: string[] } {
  const lines = results.flatMap((r) => (r.action === 'error' ? [`${config.plugin} setup: error on shim ${r.file}: ${r.why}`] : []))
  const parts: string[] = []
  for (const a of ['written', 'removed'] as const) {
    const done = results.filter((r) => r.action === a)
    if (done.length) parts.push(`${a} ${done.map((r) => baseOf(os, r.file)).join(', ')}`)
  }
  for (const r of results) if (r.action === 'left' || r.action === 'error') parts.push(`${r.action} ${baseOf(os, r.file)} (${r.why})`)
  return { lines, detail: parts.length ? [`tool shims in ${binDir}: ${parts.join(', ')}`] : [] }
}

/**
 * The rules' part (report of install-rules.mjs). lines, for the person: the files written, each backup of an edited
 * copy, each refusal not shown before (fresh: freshRefusals of the keys), each error, and that the groups after a failed
 * one were not installed (stopped). detail, for the debug log: the same with every refusal, each copy left, and how many
 * were already current.
 */
export function rulesReport(config: SetupConfig, os: string, results: readonly FileResult[], stopped: boolean, fresh: readonly string[]): { lines: string[]; detail: string[] } {
  const said: string[] = []
  const written = results.flatMap((r) => (r.action === 'written' ? [r] : []))
  if (written.length) said.push(`installed or updated: ${written.map((r) => baseOf(os, r.file)).join(', ')}`)
  for (const r of written) if (r.backup && !r.backup.deduped) said.push(`backed up ${r.file} to ${r.backup.path} before overwriting it (your edit there no longer applies)`)
  for (const r of written) if (r.backup && r.backup.deduped) said.push(`${r.file} overwritten; its previous bytes were already saved in ${r.backup.path}`)
  const refused = results.flatMap((r) => (r.action === 'refused' ? [r] : []))
  const errors = results.flatMap((r) => (r.action === 'error' ? [`error on ${r.file}: ${r.why}`] : []))
  if (stopped) errors.push('a file of an earlier group failed to install, so the groups after it were not installed or updated this session')
  const lines = [...said, ...refused.filter((r) => fresh.includes(refusalKey(r))).map((r) => `refused ${r.file}: ${r.why}`), ...errors].map((s) => `${config.plugin} setup: ${s}`)
  const detail = [
    ...said,
    ...refused.map((r) => `refused ${r.file}: ${r.why}`),
    ...errors,
    ...results.flatMap((r) => (r.action === 'left' ? [`left ${r.file}: ${r.why}`] : [])),
    `${results.filter((r) => r.action === 'unchanged').length} file(s) already current`,
  ]
  return { lines, detail }
}

/** The outcome of the shims or the rules: failed when a file failed or a group was stopped, updated when one was written or removed, else none. */
export function filesOutcome(results: readonly FileResult[], stopped: boolean): 'failed' | 'updated' | 'none' {
  if (stopped || results.some((r) => r.action === 'error')) return 'failed'
  return results.some((r) => r.action === 'written' || r.action === 'removed') ? 'updated' : 'none'
}
