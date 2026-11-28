// plugin-setup wiring, increment 5c (TRDD-P0F9IGRW Plan v2 items 3, 9 and 10): the I/O of the shims and rules functions.
// It takes over from scripts/install-rules.sh and scripts/install-rules.mjs. Under one lock in DATA it writes the tool
// shims in DATA/<shims.dir>/ and removes the stale ones, then copies each rule group in order (here rules/references/*.md
// to DATA/rules-reference/, then rules/*.md to the rules/ folder of the config dir), then keeps the record of the
// refusals already shown. Every decision and every text is in logic.ts. Nothing calls it yet but the hooks module of the
// tests' stage, hooks/plugin-setup/stage/rules-harness.ts; hooks/index.ts calls it from increment 5d.
//
// $.fs reads, lists and stats; every change to a file runs as a Node script of logic.ts (the section of RULES_LOCK says
// why), with a Node of at least 18 found as install-rules.sh found one. Each script that changes a file first checks that
// the lock still holds this session's token, and a write or a removal also checks that the file still holds the bytes the
// decision read, so a session that lost the lock, or a file changed meanwhile, changes nothing.
import type { EngineInterface } from 'claude-code'

import {
  FILE_CHANGED,
  FILE_REMOVE,
  FILE_REPLACE,
  LOCK_FREE,
  LOCK_LOST,
  LOCK_TAKE,
  RULES_LOCK,
  RULES_LOCK_STALE_MS,
  RULES_NODE_MIN,
  RULES_NOTICES,
  SHIM_FOLDERS,
  absolutePath,
  decideRule,
  decideShim,
  decideStale,
  filesOutcome,
  filesStopLine,
  freshRefusals,
  fromUtf8,
  isRecord,
  joinPath,
  lockLostLine,
  namedDataDirs,
  noDataLine,
  noticesSeen,
  noticesText,
  parseRuleMarker,
  parseSemver,
  parseShim,
  pathDirs,
  refusalKey,
  renderRule,
  ruleFiles,
  ruleTargets,
  rulesReport,
  sameBytes,
  sha256Hex,
  shimDir,
  shimReport,
  shimText,
  shimTools,
  tokenValues,
  utf8,
  versionLine,
  type Existing,
  type FileResult,
  type Semver,
  type SetupConfig,
} from './logic'
import { bytesOf, findNode, homeOrNull, look, reporter, why, type SetupContext, type SetupReport } from './register'

// A script reads and writes a few small files: 15 s, as the lock commands of register.ts get.
const SCRIPT_TIMEOUT_MS = 15_000

/** What the shims and rules work with once the lock is held. */
type Held = {
  config: SetupConfig
  os: string
  node: string
  lock: string
  token: string
  version: string
  semver: Semver
  /** The plugin root as given (the rules are read from it) and resolved (the shims bake it, as installShims did). */
  root: string
  realRoot: string
  /** DATA, the home folder as given and resolved, and the config dir, as install-rules.mjs normalize made them. */
  data: string
  home: string
  homeReal: string
  configDir: string
  cwd: string
  /** Set once a script answers that the lock no longer holds this session's token: nothing more is changed. */
  lost: boolean
}

type Ran = { ok: true; json: unknown } | { ok: false; exit: number | null; why: string }

/** Runs one script of logic.ts with the found Node and reads its answer as JSON. */
async function runScript($: EngineInterface, node: string, script: string, args: readonly string[], stdin?: string): Promise<Ran> {
  try {
    const r = await $.process.run([node, '-e', script, ...args], stdin === undefined ? { timeoutMs: SCRIPT_TIMEOUT_MS } : { stdin, timeoutMs: SCRIPT_TIMEOUT_MS })
    if (r.exitCode !== 0) return { ok: false, exit: r.exitCode, why: r.stderr === '' ? `exit ${r.exitCode}` : r.stderr }
    return { ok: true, json: JSON.parse(r.stdout) as unknown }
  } catch (error) {
    return { ok: false, exit: null, why: why(error) }
  }
}

const notesOf = (json: unknown): string[] => (isRecord(json) && Array.isArray(json.notes) ? json.notes.map(String) : [])

/** A failed change: left when the file changed after it was read (decided again next time), an error otherwise. */
function failedChange(h: Held, file: string, r: { exit: number | null; why: string }): FileResult {
  if (r.exit === LOCK_LOST) h.lost = true
  return r.exit === FILE_CHANGED ? { action: 'left', file, why: r.why } : { action: 'error', file, why: r.why }
}

/** Writes a file under the lock (FILE_REPLACE): mode octal or "" for the default; expect the sha256 the decision read, "-" for no file, "*" for any. */
async function replace($: EngineInterface, h: Held, file: string, mode: string, expect: string, backup: boolean, text: string): Promise<FileResult> {
  const r = await runScript($, h.node, FILE_REPLACE, [h.lock, h.token, file, mode, expect, backup ? '1' : '0'], text)
  if (!r.ok) return failedChange(h, file, r)
  const b = isRecord(r.json) && isRecord(r.json.backup) ? r.json.backup : null
  return { action: 'written', file, backup: b !== null && typeof b.path === 'string' ? { path: b.path, deduped: b.deduped === true } : null }
}

/** Removes a stale shim under the lock (FILE_REMOVE), only while it holds the bytes the decision read. */
async function remove($: EngineInterface, h: Held, file: string, expect: string): Promise<FileResult> {
  const r = await runScript($, h.node, FILE_REMOVE, [h.lock, h.token, file, expect])
  return r.ok ? { action: 'removed', file } : failedChange(h, file, r)
}

/**
 * A path as install-rules.mjs normalize made it: ~ and ~/ expanded with the home folder, made absolute from the session
 * folder, then where it lands when it leads somewhere (realpathSync), else as it is.
 */
async function normalized($: EngineInterface, h: { os: string; cwd: string; home: string }, p: string): Promise<string> {
  const expanded = p === '~' ? h.home : p.startsWith('~/') ? joinPath(h.os, h.home, p.slice(2)) : p
  const abs = absolutePath(h.os, h.cwd, expanded)
  try {
    return (await $.fs.stat(abs, { resolve: true })).realPath ?? abs
  } catch {
    return abs // realpathSync failed: install-rules.mjs kept the resolved path
  }
}

/** Whether a path leads somewhere, as existsSync answers: a look the host refuses counts as gone. */
async function existsQuiet($: EngineInterface, path: string): Promise<boolean> {
  try {
    return await $.fs.exists(path)
  } catch {
    return false
  }
}

type ShimEntry = { name: string; file: boolean; mode: number } | { name: string; code: string; error: string }
type ShimFolder = ShimEntry[] | { error: string }

/** The answer of SHIM_FOLDERS, checked; null when it is not of that shape. */
function shimFolders(json: unknown): { from: ShimFolder; to: ShimFolder } | null {
  const folder = (v: unknown): ShimFolder | null => {
    if (isRecord(v) && typeof v.error === 'string') return { error: v.error }
    if (!Array.isArray(v)) return null
    const out: ShimEntry[] = []
    for (const e of v) {
      if (!isRecord(e) || typeof e.name !== 'string') return null
      if (typeof e.file === 'boolean' && typeof e.mode === 'number') out.push({ name: e.name, file: e.file, mode: e.mode })
      else if (typeof e.code === 'string' && typeof e.error === 'string') out.push({ name: e.name, code: e.code, error: e.error })
      else return null
    }
    return out
  }
  if (!isRecord(json)) return null
  const from = folder(json.from)
  const to = folder(json.to)
  return from === null || to === null ? null : { from, to }
}

/** What the shim folder holds under a name (readDest of installShims): from its entry, with the bytes of a regular file. */
async function existing($: EngineInterface, file: string, entry: ShimEntry | undefined): Promise<Existing | { error: string }> {
  if (entry === undefined) return { kind: 'missing' }
  if ('error' in entry) return entry.code === 'ENOENT' ? { kind: 'missing' } : { error: entry.error }
  if (!entry.file) return { kind: 'other' }
  try {
    return { kind: 'file', bytes: await bytesOf($, file), mode: entry.mode }
  } catch (error) {
    return { error: why(error) }
  }
}

/** The baked root of a shim, looked up: whether it exists, false when the shim has none. */
async function rootThere($: EngineInterface, cur: Existing, parsed: { root: string | null } | null): Promise<boolean> {
  return cur.kind === 'file' && parsed !== null && parsed.root !== null ? existsQuiet($, parsed.root) : false
}

/**
 * The shims (installShims): a shim for each executable regular file of <root>/<shims.from>/, rewritten only as decideShim
 * allows; then each marked shim whose tool left that folder is removed, as decideStale allows. A line instead when the
 * shim folder lies in the plugin's own folder of tools.
 */
async function installShims($: EngineInterface, h: Held): Promise<{ results: FileResult[]; line: string | null }> {
  const dir = shimDir(h.config, h.os, h.realRoot, h.data)
  if (!dir.ok) return { results: [], line: dir.line }
  const seen = await runScript($, h.node, SHIM_FOLDERS, [joinPath(h.os, h.realRoot, h.config.shims.from), dir.dir])
  const folders = seen.ok ? shimFolders(seen.json) : null
  // One error for the folder, as runShims answered a throw of installShims.
  if (!seen.ok) return { results: [{ action: 'error', file: dir.dir, why: seen.why }], line: null }
  if (folders === null) return { results: [{ action: 'error', file: dir.dir, why: 'the look at the shim folders gave an answer of another shape' }], line: null }
  if ('error' in folders.from) return { results: [{ action: 'error', file: dir.dir, why: folders.from.error }], line: null }
  if ('error' in folders.to) return { results: [{ action: 'error', file: dir.dir, why: folders.to.error }], line: null }
  const tools = shimTools(folders.from.map((e) => ('error' in e ? { name: e.name, isFile: false, executable: false } : { name: e.name, isFile: e.file, executable: (e.mode & 0o111) !== 0 })))
  const there = new Map(folders.to.map((e) => [e.name, e]))
  const results: FileResult[] = []
  for (const name of tools) {
    if (h.lost) break
    const file = joinPath(h.os, dir.dir, name)
    const want = shimText(h.config, h.os, { root: h.realRoot, name, version: h.version, data: h.data })
    const cur = await existing($, file, there.get(name))
    if ('error' in cur) {
      results.push({ action: 'error', file, why: cur.error })
      continue
    }
    const parsed = cur.kind === 'file' ? parseShim(h.config, cur.bytes) : null
    const d = decideShim({ want: utf8(want), cur, parsed, rootExists: await rootThere($, cur, parsed), realRoot: h.realRoot, semver: h.semver })
    if (d.action === 'write') results.push(await replace($, h, file, '755', cur.kind === 'file' ? await sha256Hex(cur.bytes) : '-', false, want))
    else results.push(d.action === 'unchanged' ? { action: 'unchanged', file } : { action: 'left', file, why: d.why })
  }
  for (const e of folders.to) {
    if (h.lost) break
    if (tools.includes(e.name)) continue
    const file = joinPath(h.os, dir.dir, e.name)
    const cur = await existing($, file, e)
    if ('error' in cur) {
      results.push({ action: 'error', file, why: cur.error })
      continue
    }
    const parsed = cur.kind === 'file' ? parseShim(h.config, cur.bytes) : null
    const d = decideStale({ cur, parsed, rootExists: await rootThere($, cur, parsed), semver: h.semver })
    if (d.action === 'remove' && cur.kind === 'file') results.push(await remove($, h, file, await sha256Hex(cur.bytes)))
    else if (d.action === 'left') results.push({ action: 'left', file, why: d.why })
  }
  return { results, line: null }
}

/** The names in a folder; none when it cannot be listed, as listMd of install-rules.mjs read any failure. */
async function namesIn($: EngineInterface, dir: string): Promise<string[]> {
  try {
    return (await $.fs.list(dir)).map((e) => e.name)
  } catch {
    return []
  }
}

/** One copy (installOne): the shipped text with its tokens filled in, written only as decideRule allows. */
async function installRule($: EngineInterface, h: Held, from: string, file: string, shared: boolean, tokens: Readonly<Record<string, string>>): Promise<FileResult> {
  let text: string
  try {
    text = await $.fs.read(from)
  } catch (error) {
    return { action: 'error', file, why: why(error) }
  }
  const r = await renderRule(h.config, text, h.version, tokens)
  if (!r.ok) return { action: 'error', file, why: r.why }
  const l = await look($, file)
  if (l.kind === 'refused') return { action: 'error', file, why: l.why }
  // A folder, a link that leads nowhere, or a device is never written through.
  if (l.kind === 'dir' || l.kind === 'other') return { action: 'error', file, why: 'not a regular file' }
  let cur: Uint8Array | null = null
  if (l.kind === 'file') {
    try {
      cur = await bytesOf($, file)
    } catch (error) {
      return { action: 'error', file, why: why(error) }
    }
  }
  // The DATA dirs a shared copy names are looked up only when they can change the decision: a copy of this plugin that
  // differs from the one due.
  const named: { path: string; exists: boolean }[] = []
  const own = shared && cur !== null && !sameBytes(cur, r.bytes) ? parseRuleMarker(h.config, cur) : null
  for (const d of own === null ? [] : namedDataDirs(h.config, fromUtf8(own.body))) {
    const path = await normalized($, h, d)
    named.push({ path, exists: await existsQuiet($, path) })
  }
  const d = await decideRule({ config: h.config, want: r.bytes, cur, shared, semver: h.semver, dataNorm: h.data, named })
  if (d.action === 'unchanged') return { action: 'unchanged', file }
  if (d.action === 'left') return { action: 'left', file, why: d.why }
  if (d.action === 'refused') return { action: 'refused', file, why: d.why, sha: d.sha }
  return replace($, h, file, '', cur === null ? '-' : await sha256Hex(cur), d.backup, fromUtf8(r.bytes))
}

/** The rule groups in order (installLocked): an error in one group stops the groups after it. */
async function installRules($: EngineInterface, h: Held): Promise<{ results: FileResult[]; stopped: boolean }> {
  const tokens = tokenValues(h.config, h.os, h.data, h.homeReal)
  const results: FileResult[] = []
  for (const g of ruleTargets(h.config, h.os, { root: h.root, data: h.data, configDir: h.configDir })) {
    if (results.some((r) => r.action === 'error')) return { results, stopped: true }
    for (const name of ruleFiles(await namesIn($, g.from))) {
      if (h.lost) break
      results.push(await installRule($, h, joinPath(h.os, g.from, name), joinPath(h.os, g.dest, name), g.shared, tokens))
    }
  }
  return { results, stopped: false }
}

/**
 * shims and rules, each switched on or off, under one lock as install-rules.mjs ran them: the shims first, so no rule
 * names a shim that is not there yet. A stop before the lock (no DATA, no version, no home folder, no Node, the lock not
 * taken) is said once, by the first function switched on; the other keeps it in its detail. The notes of the lock go to
 * the detail of the last function switched on.
 */
export async function runShimsAndRules($: EngineInterface, ctx: SetupContext, enabled: { shims: boolean; rules: boolean }): Promise<[SetupReport, SetupReport]> {
  const shims = reporter('shims')
  const rules = reporter('rules')
  // WHY before any look: a function that is switched off makes no call at all.
  if (!enabled.shims && !enabled.rules) return [shims('off'), rules('off')]
  const stop = (outcome: string, line: string | null, detail: string[] = []): [SetupReport, SetupReport] => {
    const lines = line === null ? [] : [line]
    if (!enabled.shims) return [shims('off'), rules(outcome, lines, detail)]
    return [shims(outcome, lines, detail), enabled.rules ? rules(outcome, [], [...lines, ...detail]) : rules('off')]
  }
  const { config, os, cwd } = ctx
  if (ctx.data === null) return stop('skip', noDataLine(config))
  const manifest = joinPath(os, ctx.root, '.claude-plugin/plugin.json')
  let version: string
  try {
    const parsed: unknown = JSON.parse(await $.fs.read(manifest))
    if (!isRecord(parsed) || typeof parsed.version !== 'string') throw new Error('it holds no version')
    version = parsed.version
  } catch (error) {
    return stop('failed', filesStopLine(config, `${manifest} could not be read (${why(error)})`))
  }
  const semver = parseSemver(version)
  if (semver === null) return stop('failed', versionLine(config, version))
  const home = await homeOrNull($)
  if (home === null) return stop('failed', filesStopLine(config, 'the home folder is not known (HOME and USERPROFILE are unset)'))
  const paths = { os, cwd, home }
  const data = await normalized($, paths, ctx.data)
  // WHY the literal name: the host answers $.env.get only for a name the module spells out. Claude Code keeps rules/ under
  // CLAUDE_CONFIG_DIR when it is set, else under ~/.claude, which install-rules.mjs configDir did not resolve either.
  const rawConfigDir = ((await $.env.get('CLAUDE_CONFIG_DIR')) ?? '').trim()
  const configDir = rawConfigDir === '' ? joinPath(os, home, '.claude') : await normalized($, paths, rawConfigDir)
  const dirs = pathDirs(os, (await $.env.get('PATH')) ?? '').map((d) => absolutePath(os, cwd, d))
  // pick_node 18 of install-rules.sh: no ABI, no top; fnm is asked from the top of the deps range down (findNode).
  const node = await findNode($, os, dirs, null, { min: RULES_NODE_MIN, max: Number.POSITIVE_INFINITY }, cwd, config.deps === null ? RULES_NODE_MIN : config.deps.node.max)
  if (node === null) return stop('skip', filesStopLine(config, `no Node ${RULES_NODE_MIN} or newer was found`))
  const lock = joinPath(os, data, RULES_LOCK)
  // WHY CLAUDE_PID: the lock names the Claude Code process of this session, which outlives the script that takes it.
  const taken = await runScript($, node.path, LOCK_TAKE, [lock, ctx.env?.CLAUDE_PID ?? '', String(RULES_LOCK_STALE_MS)])
  if (!taken.ok) return stop('failed', filesStopLine(config, `the lock ${lock} could not be taken (${taken.why})`))
  const notes = notesOf(taken.json)
  const token = isRecord(taken.json) && typeof taken.json.token === 'string' ? taken.json.token : null
  if (token === null) return stop('busy', null, notes.map((n) => `lock: ${n}`))
  const h: Held = {
    config,
    os,
    node: node.path,
    lock,
    token,
    version,
    semver,
    root: ctx.root,
    realRoot: await normalized($, paths, ctx.root),
    data,
    home,
    homeReal: await normalized($, paths, home),
    configDir,
    cwd,
    lost: false,
  }
  let shimOut: { results: FileResult[]; line: string | null } = { results: [], line: null }
  let ruleOut: { results: FileResult[]; stopped: boolean } = { results: [], stopped: false }
  let fresh: string[] = []
  let rulesLeft = false
  try {
    if (enabled.shims) shimOut = await installShims($, h)
    rulesLeft = enabled.rules && h.lost
    if (enabled.rules && !h.lost) {
      ruleOut = await installRules($, h)
      const keys = ruleOut.results.flatMap((r) => (r.action === 'refused' ? [refusalKey(r)] : []))
      const record = joinPath(os, data, RULES_NOTICES)
      let text: string | null = null
      try {
        text = await $.fs.read(record)
      } catch {
        text = null // the first run: no record yet
      }
      const seen = noticesSeen(text)
      fresh = freshRefusals(keys, seen)
      // Best effort, as in install-rules.mjs: a record not written only shows the same refusals once more.
      if (!h.lost && keys.join('\n') !== seen.join('\n')) await replace($, h, record, '', '*', false, noticesText(keys))
    }
  } finally {
    const freed = await runScript($, node.path, LOCK_FREE, [lock, token])
    notes.push(...(freed.ok ? notesOf(freed.json) : [`could not free ${lock} (${freed.why})`]))
  }
  const lockDetail = notes.map((n) => `lock: ${n}`)
  const binDir = joinPath(os, data, config.shims.dir)
  const s = shimReport(config, os, shimOut.results, binDir)
  const shimsReport = !enabled.shims
    ? shims('off')
    : shimOut.line !== null
      ? shims('failed', [shimOut.line], enabled.rules ? [] : lockDetail)
      : shims(filesOutcome(shimOut.results, false), s.lines, enabled.rules ? s.detail : [...s.detail, ...lockDetail])
  if (!enabled.rules) return [shimsReport, rules('off')]
  // The lock was lost during the shims: no rule was looked at, and saying that none was due would be false.
  if (rulesLeft) return [shimsReport, rules('failed', [lockLostLine(config, lock)], lockDetail)]
  const r = rulesReport(config, os, ruleOut.results, ruleOut.stopped, fresh)
  return [shimsReport, rules(filesOutcome(ruleOut.results, ruleOut.stopped), r.lines, [...r.detail, ...lockDetail])]
}
