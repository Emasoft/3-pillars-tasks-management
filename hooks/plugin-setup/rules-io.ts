// plugin-setup wiring, increment 5c (TRDD-P0F9IGRW Plan v2 items 3, 9 and 10): the I/O of the shims and rules functions.
// It takes over from scripts/install-rules.sh and scripts/install-rules.mjs. Under one lock in DATA it writes the tool
// shims in DATA/<shims.dir>/ and removes the stale ones, then copies each rule group in order (here rules/references/*.md
// to DATA/rules-reference/, then rules/*.md to the rules/ folder of the config dir), then keeps the record of the
// refusals already shown. Every decision and every text is in logic.ts. Its caller is start.ts (increment 5d), which
// hooks/index.ts runs at each session start.
//
// $.fs reads, lists and stats; every change to a file runs as a Node script of logic.ts (the section of RULES_LOCK says
// why), with a Node of at least 18 found as install-rules.sh found one. Each script that changes a file checks that the
// lock still holds this session's token, at its start and again right before the rename or the unlink, and a write or a
// removal also checks that the file still holds the bytes the decision read; a session that lost the lock, or a file
// changed meanwhile, replaces or removes nothing (a backup it already made stays). A look the host refuses never counts
// as missing: it stops the shims and rules with a line (TRDD-P0F9IGRW change C, rulings 1 and 2).
import type { EngineInterface, FsStat } from 'claude-code'

import {
  FILE_CHANGED,
  FILE_REMOVE,
  FILE_REPLACE,
  FILES_STOPPED,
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
  isHeldBack,
  isMissing,
  isRecord,
  joinPath,
  lockLostLine,
  lookLine,
  namedDataDirs,
  noDataLine,
  noticesSeen,
  noticesText,
  parseRuleMarker,
  parseSemver,
  parseShim,
  pathDirs,
  recordReadLine,
  recordWriteLine,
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
  type ShimsDone,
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
  /** Set by installShims once it has checked every tool and stale name: what the path function needs (TRDD-20HF9816). */
  done: ShimsDone | null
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

/** What normalized needs: the system, the session folder, the home folder as given, and the config for its lines. */
type Paths = { os: string; cwd: string; home: string; config: SetupConfig }

/**
 * A look the shims and rules cannot read past (TRDD-P0F9IGRW change C, ruling 1): it stops both with this line, and the
 * path never counts as gone. Thrown by normalized and presence, caught by runShimsAndRules.
 */
class Stop extends Error {}

/**
 * A path as install-rules.mjs normalize made it: ~ and ~/ expanded with the home folder, made absolute from the session
 * folder, then where it lands when it leads somewhere (realpathSync), else as it is. Only "failed: ENOENT" is missing,
 * and a link that leads nowhere is as missing (realpathSync failed on both). WHY a refusal stops (ruling 1 of change C):
 * a DATA dir, a root or a home folder read as missing because the host refused the look would install for a path that
 * is not the real one.
 */
async function normalized($: EngineInterface, h: Paths, p: string): Promise<string> {
  const expanded = p === '~' ? h.home : p.startsWith('~/') ? joinPath(h.os, h.home, p.slice(2)) : p
  const abs = absolutePath(h.os, h.cwd, expanded)
  let s: FsStat
  try {
    s = await $.fs.stat(abs, { resolve: true })
  } catch (error) {
    if (isMissing(why(error))) return abs
    throw new Stop(lookLine(h.config, abs, why(error), FILES_STOPPED))
  }
  if (s.realPath !== undefined) return s.realPath
  if (isHeldBack(s)) throw new Stop(lookLine(h.config, abs, 'the host held the look back', FILES_STOPPED))
  return abs
}

/**
 * Whether a path leads somewhere, for the baked root of a shim and a DATA dir a rule names, as existsSync of
 * install-rules.mjs answered it: "failed: ENOENT" and a link that leads nowhere are gone, anything else that answers is
 * there. WHY not $.fs.exists: it answers false for a path in a folder the OS refuses as for a missing one (measured
 * 2026-11-28), and a refused root read as gone would rewrite or remove a valid shim (ruling 1 of change C). So any other
 * rejection, and a look held back by a hook, stops the shims and rules with a line. WHY a link that leads nowhere is
 * gone: stat answers it without rejecting (kind other, its own size and time, no realPath, measured), and counted as there
 * it would leave a shim of this version pointing at a launcher that is not there.
 */
async function presence($: EngineInterface, h: Held, path: string): Promise<boolean> {
  let s: FsStat
  try {
    s = await $.fs.stat(path, { resolve: true })
  } catch (error) {
    if (isMissing(why(error))) return false
    throw new Stop(lookLine(h.config, path, why(error), FILES_STOPPED))
  }
  if (isHeldBack(s)) throw new Stop(lookLine(h.config, path, 'the host held the look back', FILES_STOPPED))
  return !(s.kind === 'other' && s.isLink && s.realPath === undefined)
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

/** The baked root of a shim, looked up: whether it is there; false when the shim has none. */
async function rootThere($: EngineInterface, h: Held, cur: Existing, parsed: { root: string | null } | null): Promise<boolean> {
  return cur.kind === 'file' && parsed !== null && parsed.root !== null ? presence($, h, parsed.root) : false
}

/** A shim folder that cannot be looked at: one error for the folder, and no shim is written or removed. */
function folderError(results: FileResult[], dir: string, why: string): null {
  results.push({ action: 'error', file: dir, why })
  return null
}

/**
 * The shims (installShims), each result added to results: a shim for each executable regular file of
 * <root>/<shims.from>/, rewritten only as decideShim allows; then each marked shim whose tool left that folder is removed,
 * as decideStale allows. A line instead when the shim folder lies in the plugin's own folder of tools.
 */
async function installShims($: EngineInterface, h: Held, results: FileResult[]): Promise<string | null> {
  const dir = shimDir(h.config, h.os, h.realRoot, h.data)
  if (!dir.ok) return dir.line
  const seen = await runScript($, h.node, SHIM_FOLDERS, [joinPath(h.os, h.realRoot, h.config.shims.from), dir.dir])
  // One error for the folder, as runShims answered a throw of installShims.
  if (!seen.ok) return folderError(results, dir.dir, seen.why)
  const folders = shimFolders(seen.json)
  if (folders === null) return folderError(results, dir.dir, 'the look at the shim folders gave an answer of another shape')
  if ('error' in folders.from) return folderError(results, dir.dir, folders.from.error)
  if ('error' in folders.to) return folderError(results, dir.dir, folders.to.error)
  const tools = shimTools(folders.from.map((e) => ('error' in e ? { name: e.name, isFile: false, executable: false } : { name: e.name, isFile: e.file, executable: (e.mode & 0o111) !== 0 })))
  const there = new Map(folders.to.map((e) => [e.name, e]))
  // The tools that have a shim of this copy in the folder now (written or unchanged): the path function counts on them.
  const shimmed = new Set<string>()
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
    const d = decideShim({ want: utf8(want), cur, parsed, rootExists: await rootThere($, h, cur, parsed), realRoot: h.realRoot, semver: h.semver })
    let r: FileResult
    if (d.action === 'write') r = await replace($, h, file, '755', cur.kind === 'file' ? await sha256Hex(cur.bytes) : '-', false, want)
    else r = d.action === 'unchanged' ? { action: 'unchanged', file } : { action: 'left', file, why: d.why }
    results.push(r)
    if (r.action === 'written' || r.action === 'unchanged') shimmed.add(name)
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
    const d = decideStale({ cur, parsed, rootExists: await rootThere($, h, cur, parsed), semver: h.semver })
    if (d.action === 'remove' && cur.kind === 'file') results.push(await remove($, h, file, await sha256Hex(cur.bytes)))
    else if (d.action === 'left') results.push({ action: 'left', file, why: d.why })
  }
  // WHY only here, at the end (TRDD-20HF9816): a refused look above throws Stop and leaves done null, so the path function
  // never puts on PATH a folder whose check stopped. A tool the loop did not reach (the lock was lost) has no shim counted.
  h.done = { dir: dir.dir, without: tools.filter((name) => !shimmed.has(name)) }
  return null
}

/** The shims report with what the path function needs (TRDD-20HF9816), when installShims checked every tool. */
const withDone = (report: SetupReport, done: ShimsDone | null): SetupReport => (done === null ? report : { ...report, done })

/**
 * The names in a rule folder: none when it is missing, as listMd of install-rules.mjs read it. WHY another failure is an
 * error (ruling 2 of change C): listMd read every failure as an empty folder, so a folder the host refused installed
 * nothing and said nothing.
 */
async function namesIn($: EngineInterface, dir: string): Promise<{ names: string[] } | { why: string }> {
  try {
    return { names: (await $.fs.list(dir)).map((e) => e.name) }
  } catch (error) {
    return isMissing(why(error)) ? { names: [] } : { why: why(error) }
  }
}

/** The record of refusals: its text, null when it is missing; why, when it cannot be read for another reason. */
async function recordText($: EngineInterface, record: string): Promise<{ text: string | null } | { why: string }> {
  try {
    return { text: await $.fs.read(record) }
  } catch (error) {
    return isMissing(why(error)) ? { text: null } : { why: why(error) }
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
  // A folder, a link that leads nowhere ($.fs.stat follows links and answers kind other for one that leads nowhere,
  // measured 2026-11-28) or a device is an error, and it is left as it is. install-rules.mjs failed on a folder (EISDIR)
  // and replaced a dangling link with the file, since its rename replaces the link; here the link stays and is named.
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
  // differs from the one due. A refused look at one stops the shims and rules (presence).
  const named: { path: string; exists: boolean }[] = []
  const own = shared && cur !== null && !sameBytes(cur, r.bytes) ? parseRuleMarker(h.config, cur) : null
  for (const d of own === null ? [] : namedDataDirs(h.config, fromUtf8(own.body))) {
    const path = await normalized($, h, d)
    named.push({ path, exists: await presence($, h, path) })
  }
  const d = await decideRule({ config: h.config, want: r.bytes, cur, shared, semver: h.semver, dataNorm: h.data, named })
  if (d.action === 'unchanged') return { action: 'unchanged', file }
  if (d.action === 'left') return { action: 'left', file, why: d.why }
  if (d.action === 'refused') return { action: 'refused', file, why: d.why, sha: d.sha }
  return replace($, h, file, '', cur === null ? '-' : await sha256Hex(cur), d.backup, fromUtf8(r.bytes))
}

/** The rule groups in order (installLocked), each result added to results: an error in one group stops the groups after it (true). */
async function installRules($: EngineInterface, h: Held, results: FileResult[]): Promise<boolean> {
  const tokens = tokenValues(h.config, h.os, h.data, h.homeReal)
  for (const g of ruleTargets(h.config, h.os, { root: h.root, data: h.data, configDir: h.configDir })) {
    if (results.some((r) => r.action === 'error')) return true
    const listed = await namesIn($, g.from)
    if ('why' in listed) {
      results.push({ action: 'error', file: g.from, why: listed.why })
      continue
    }
    for (const name of ruleFiles(listed.names)) {
      if (h.lost) break
      results.push(await installRule($, h, joinPath(h.os, g.from, name), joinPath(h.os, g.dest, name), g.shared, tokens))
    }
  }
  return false
}

/**
 * shims and rules, each switched on or off, under one lock as install-rules.mjs ran them: the shims first, so no rule
 * names a shim that is not there yet. A stop before the lock (no DATA, no version, no home folder, a refused look, no
 * Node, the lock not taken) is said once, by the first function switched on; the other keeps it in its detail. A refused
 * look after the lock stops both the same way, said by the function it stopped. The notes of the lock go to the detail
 * of the last function switched on.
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
  const paths: Paths = { os, cwd, home, config }
  // WHY every path is resolved before the lock is taken: a refused look stops (ruling 1 of change C), and a stop between
  // taking the lock and the try that frees it would leave the lock held at every session start.
  let data: string
  let configDir: string
  let realRoot: string
  let homeReal: string
  try {
    data = await normalized($, paths, ctx.data)
    // WHY the literal name: the host answers $.env.get only for a name the module spells out. Claude Code keeps rules/
    // under CLAUDE_CONFIG_DIR when it is set, else under ~/.claude, which install-rules.mjs configDir did not resolve either.
    const rawConfigDir = ((await $.env.get('CLAUDE_CONFIG_DIR')) ?? '').trim()
    configDir = rawConfigDir === '' ? joinPath(os, home, '.claude') : await normalized($, paths, rawConfigDir)
    realRoot = await normalized($, paths, ctx.root)
    homeReal = await normalized($, paths, home)
  } catch (error) {
    if (error instanceof Stop) return stop('failed', error.message)
    throw error
  }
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
  const h: Held = { config, os, node: node.path, lock, token, version, semver, root: ctx.root, realRoot, data, home, homeReal, configDir, cwd, lost: false, done: null }
  const shimResults: FileResult[] = []
  const ruleResults: FileResult[] = []
  let shimLine: string | null = null
  let stopped = false
  let refusal: { line: string; in: 'shims' | 'rules' } | null = null
  let fresh: string[] = []
  let recordLine: string | null = null
  const recordDetail: string[] = []
  let rulesLeft = false
  try {
    if (enabled.shims) shimLine = await installShims($, h, shimResults)
    rulesLeft = enabled.rules && h.lost
    if (enabled.rules && !h.lost) {
      try {
        stopped = await installRules($, h, ruleResults)
      } catch (error) {
        if (error instanceof Stop) refusal = { line: error.message, in: 'rules' }
        throw error
      }
      const keys = ruleResults.flatMap((r) => (r.action === 'refused' ? [refusalKey(r)] : []))
      const record = joinPath(os, data, RULES_NOTICES)
      const read = await recordText($, record)
      if ('why' in read) {
        // WHY every refusal is shown (change C, item 3): the record that says which were shown cannot be read.
        fresh = keys
        recordLine = recordReadLine(config, record, read.why)
      } else {
        const seen = noticesSeen(read.text)
        fresh = freshRefusals(keys, seen)
        if (!h.lost && keys.join('\n') !== seen.join('\n')) {
          const w = await replace($, h, record, '', '*', false, noticesText(keys))
          if (w.action === 'error' || w.action === 'left') recordDetail.push(recordWriteLine(record, w.why))
        }
      }
    }
  } catch (error) {
    if (!(error instanceof Stop)) throw error
    refusal ??= { line: error.message, in: 'shims' }
  } finally {
    const freed = await runScript($, node.path, LOCK_FREE, [lock, token])
    notes.push(...(freed.ok ? notesOf(freed.json) : [`could not free ${lock} (${freed.why})`]))
  }
  const lockDetail = notes.map((n) => `lock: ${n}`)
  const s = shimReport(config, os, shimResults, joinPath(os, data, config.shims.dir))
  // A refused look (ruling 1) stops both: said by the function it stopped; one not run yet keeps it in its detail.
  const shimRefusal = refusal !== null && refusal.in === 'shims' ? [refusal.line] : []
  const shimsReport = !enabled.shims
    ? shims('off')
    : shimLine !== null
      ? shims('failed', [shimLine], enabled.rules ? [] : lockDetail)
      : withDone(shims(shimRefusal.length > 0 ? 'failed' : filesOutcome(shimResults, false), [...s.lines, ...shimRefusal], enabled.rules ? s.detail : [...s.detail, ...lockDetail]), h.done)
  if (!enabled.rules) return [shimsReport, rules('off')]
  if (shimRefusal.length > 0) return [shimsReport, rules('failed', [], [...shimRefusal, ...lockDetail])]
  // The lock was lost during the shims: no rule was looked at, and saying that none was due would be false.
  if (rulesLeft) return [shimsReport, rules('failed', [lockLostLine(config, lock)], lockDetail)]
  const r = rulesReport(config, os, ruleResults, stopped, fresh)
  const extra = [...(refusal !== null ? [refusal.line] : []), ...(recordLine !== null ? [recordLine] : [])]
  return [shimsReport, rules(extra.length > 0 ? 'failed' : filesOutcome(ruleResults, stopped), [...r.lines, ...extra], [...r.detail, ...recordDetail, ...lockDetail])]
}
