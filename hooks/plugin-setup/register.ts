// plugin-setup wiring, increment 5b (TRDD-P0F9IGRW Plan v2 item 3): the I/O of the bundles and deps functions, and of
// the path function (TRDD-20HF9816). It looks at the machine and the files, runs the commands and writes the stamps;
// every decision and every text is in logic.ts.
// Its caller is start.ts (increment 5d), which hooks/index.ts runs at each session start and which owns each function's
// switch (PRRD G58.1) and where the lines go (PRRD G59.1). rules-io.ts (increment 5c, the shims and rules) reuses its
// Node search (findNode), its looks and its report shape.
//
// It takes over from scripts/ensure-deps.sh (deps) and adds the check of the bundles, which runs nothing (TRDD-0IKZJBOO).
// Every call goes through $: $.session.machine for the platform, $.process.hookEnv for DATA and for the env the install
// runs with, $.env.get for PATH and the Node folders, $.env.set for PATH (path), $.fs for files, and $.process.run with
// an argv, never through a shell. WHY no shell: the mod is a hooks module so that it also runs on Windows without Git
// Bash, where the .sh hooks cannot; npm runs there as node.exe npm-cli.js, since Windows starts npm.cmd only through
// cmd.exe.
// cspell:ignore sysname
import type { EngineInterface } from 'claude-code'

import {
  BUNDLES_STOPPED,
  CONFIG_FILE,
  DEPS_LOCK_FREE,
  DEPS_LOCK_TAKE,
  DEPS_STEP_RUN,
  LOCK_LOST,
  LOCK_POLL_MS,
  NODE_PROBE,
  absolutePath,
  bundlesDecision,
  bundlesFor,
  chooseNode,
  configLine,
  copyLine,
  cwdLine,
  depsDecision,
  depsLockLostLine,
  depsLostText,
  dirOf,
  fnmArgs,
  installOutcome,
  isMissing,
  joinPath,
  lockFailLine,
  lockGiveUpLine,
  lockWaitMs,
  lookLine,
  machineLine,
  manifestDepNames,
  manifestLine,
  manifestStamp,
  nodeCandidates,
  nodeExe,
  npmCliBeside,
  nvmRoot,
  parseConfig,
  parseProbe,
  pathDecision,
  pathDirs,
  pathWith,
  platformOf,
  stampLine,
  stampValue,
  stepArgv,
  unlockLine,
  type BundleState,
  type DepsDecision,
  type Platform,
  type ProbedNode,
  type SetupConfig,
  type ShimsDone,
} from './logic'

/** What a session start knows before bundles and deps run (loadSetup). */
export type SetupContext = {
  root: string
  /** darwin, linux or win32; another system keeps POSIX paths and has no platform. */
  os: string
  platform: Platform | null
  config: SetupConfig
  /** The hook env, which the install steps run with; null when $.process.hookEnv rejected. */
  env: Record<string, string> | null
  /** DATA, the CLAUDE_PLUGIN_DATA of the hook env; null when it is not known. */
  data: string | null
  /** The session folder ($.session.cwd(), absolute): relative PATH entries and Node candidates are made absolute from it. */
  cwd: string
}

/** What one function did. */
export type SetupReport = {
  fn: 'bundles' | 'deps' | 'shims' | 'rules' | 'path'
  /**
   * bundles: off, unsupported, none, missing or failed. deps: off, none, skip, refused, installed, failed or busy. shims
   * and rules (rules-io.ts): off, skip, busy, none, updated or failed. path: off, skip, none, set or refused.
   */
  outcome: string
  /** For the person: what failed or was left undone; empty when all went well or nothing was due. */
  lines: string[]
  /** For the debug log: why nothing was due, what was done, and the stderr of a command that failed (5d masks it there). */
  detail: string[]
  /** The shims alone: the folder and the tools left without a shim, once every tool was checked; absent when they stopped (TRDD-20HF9816). */
  done?: ShimsDone
}

// $.process.run waits 30 s by default and ten minutes at most. A probe gets what bin/trddgrep.mjs gives it; an npm step
// gets the most, since npm ci takes minutes on a slow network.
const PROBE_TIMEOUT_MS = 15_000
const LOCK_TIMEOUT_MS = 15_000
const LONG_TIMEOUT_MS = 600_000

export const why = (error: unknown): string => (error instanceof Error ? error.message : String(error))
export const reporter =
  (fn: SetupReport['fn']) =>
  (outcome: string, lines: string[] = [], detail: string[] = []): SetupReport => ({ fn, outcome, lines, detail })

export type Look = { kind: 'file' | 'dir' | 'other'; size: number; mtimeMs: number } | { kind: 'missing' } | { kind: 'refused'; why: string }

/** What a path leads to. Only the ENOENT of the host is missing; any other rejection is a refusal (isMissing says why). */
export async function look($: EngineInterface, path: string): Promise<Look> {
  try {
    const s = await $.fs.stat(path)
    return { kind: s.kind, size: s.size, mtimeMs: s.mtimeMs }
  } catch (error) {
    const message = why(error)
    return isMissing(message) ? { kind: 'missing' } : { kind: 'refused', why: message }
  }
}

/** What a look says about a bundle: only a regular file of at least one byte is there, as logic.ts BundleState states. */
const bundleState = (l: Exclude<Look, { kind: 'refused' }>): BundleState =>
  l.kind === 'missing' ? 'missing' : l.kind !== 'file' ? 'not a file' : l.size > 0 ? 'present' : 'empty'

/** A file's text; null when it cannot be read. A stamp read so counts as no stamp; a manifest so is refused by depsDecision. */
async function textOrNull($: EngineInterface, path: string): Promise<string | null> {
  try {
    return await $.fs.read(path)
  } catch {
    return null
  }
}

export async function bytesOf($: EngineInterface, path: string): Promise<Uint8Array> {
  const { base64 } = await $.fs.read(path, { as: 'bytes' })
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

/** The path of the first folder of dirs that holds a file of this name; null when none does. */
async function firstFile($: EngineInterface, os: string, dirs: readonly string[], name: string): Promise<string | null> {
  for (const dir of dirs) {
    const path = joinPath(os, dir, name)
    if ((await look($, path)).kind === 'file') return path
  }
  return null
}

/** The names of the folders (and links) in a folder; none when it cannot be listed, as find-node.sh skips an nvm it cannot list. */
async function folderNames($: EngineInterface, dir: string): Promise<string[]> {
  try {
    return (await $.fs.list(dir)).filter((e) => e.kind === 'dir' || e.isLink).map((e) => e.name)
  } catch {
    return []
  }
}

/** The home folder: HOME, or USERPROFILE where HOME is unset (as mod-manager/files.ts reads it); null when neither is set. */
export async function homeOrNull($: EngineInterface): Promise<string | null> {
  const home = await $.env.get('HOME')
  if (home) return home
  const profile = await $.env.get('USERPROFILE')
  return profile ? profile : null
}

/**
 * The platform, the session folder, the config at the plugin root, the hook env and DATA. ok false, with the line, when
 * the machine, the session folder or the config cannot be read: then no function runs. A hook env that cannot be made
 * stops nothing here: deps then says that DATA is not known, and the check of the bundles needs none.
 */
export async function loadSetup($: EngineInterface): Promise<{ ok: true; ctx: SetupContext } | { ok: false; line: string }> {
  const root = $.plugin.root
  let platform: Platform | null
  try {
    const machine = await $.session.machine()
    platform = platformOf(machine.sysname, machine.machine)
  } catch (error) {
    return { ok: false, line: machineLine(why(error)) }
  }
  let cwd: string
  try {
    cwd = await $.session.cwd()
  } catch (error) {
    return { ok: false, line: cwdLine(why(error)) }
  }
  const os = platform === null ? '' : platform.os
  const file = joinPath(os, root, CONFIG_FILE)
  let text: string
  try {
    text = await $.fs.read(file)
  } catch (error) {
    return { ok: false, line: configLine(file, `could not be read (${why(error)})`) }
  }
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (error) {
    return { ok: false, line: configLine(file, `is not JSON (${why(error)})`) }
  }
  const parsed = parseConfig(value)
  if (!parsed.ok) return { ok: false, line: configLine(file, `is not a valid setup config: ${parsed.errors.join('; ')}`) }
  let env: Record<string, string> | null = null
  try {
    env = await $.process.hookEnv()
  } catch {
    // It rejects when it cannot make DATA: deps then says the data dir is not known; the check of the bundles needs none.
  }
  const data = env !== null && env.CLAUDE_PLUGIN_DATA ? env.CLAUDE_PLUGIN_DATA : null
  return { ok: true, ctx: { root, os, platform, config: parsed.config, env, data, cwd } }
}

/**
 * bundles: looks at each bundle declared for this platform and names those that are not there, with the way to get them
 * back. It starts no process in any case (logic.ts bundlesDecision says why).
 */
export async function runBundles($: EngineInterface, ctx: SetupContext, enabled: boolean): Promise<SetupReport> {
  const report = reporter('bundles')
  // WHY before any look: a function that is switched off makes no call at all.
  if (!enabled) return report('off')
  const { config, os, platform, root } = ctx
  const states = new Map<string, BundleState>()
  for (const rel of platform === null ? [] : (bundlesFor(config, platform) ?? [])) {
    const l = await look($, joinPath(os, root, rel))
    // WHY a refusal stops (TRDD-P0F9IGRW Plan v2 item 14): a bundle the host refuses to show may be there, so it is named
    // as not checked, never as missing.
    if (l.kind === 'refused') return report('failed', [lookLine(config, rel, l.why, BUNDLES_STOPPED)])
    states.set(rel, bundleState(l))
  }
  const decision = bundlesDecision({ config, enabled, platform, states })
  if (decision.kind === 'off') return report('off')
  if (decision.kind === 'unsupported') return report('unsupported', [decision.line])
  if (decision.kind === 'none') return report('none', [], [`every bundle is present: ${decision.bundles.join(', ')}`])
  return report('missing', [decision.line])
}

/**
 * path (TRDD-20HF9816, GitHub issue 53): puts the folder the shims function wrote first on PATH with $.env.set, once, so
 * a bare trddgrep, prrdgrep or specgrep runs this plugin's tools; pathDecision of logic.ts says when it does nothing. It
 * says everything in the debug log alone: a { deny } or an error of $.env.set is a detail line, never a line for the
 * person and never a failed setup, since the tools still run by the paths the rules give.
 */
export async function runPath($: EngineInterface, ctx: SetupContext, enabled: boolean, shims: SetupReport): Promise<SetupReport> {
  const report = reporter('path')
  // WHY before any read: a function that is switched off makes no call at all.
  if (!enabled) return report('off')
  try {
    // WHY only AIM_AGENT_NAME: it marks a session of the AI Maestro harness; the other variable the harness sets, AID_AUTH,
    // is secret and stays unread. WHY literal names: the host answers only for a name that the module spells out.
    // WHY an empty value is no harness: the AI Maestro launcher (Emasoft/ai-maestro pull request 193) takes an empty
    // AIM_AGENT_NAME as unset, and the two must agree on which session is the harness's.
    const harness = ((await $.env.get('AIM_AGENT_NAME')) ?? '') !== ''
    const path = (await $.env.get('PATH')) ?? ''
    const d = pathDecision({ os: ctx.os, data: ctx.data, shims: shims.outcome !== 'off', done: shims.done ?? null, harness, path })
    if (d.action === 'none') return report(d.outcome, [], [d.why])
    const set = await $.env.set('PATH', d.path)
    if (set.deny !== undefined) return report('refused', [], [`PATH was not set (${set.deny})`])
    return report('set', [], [`${pathDirs(ctx.os, d.path)[0]} is now the first entry of PATH`])
  } catch (error) {
    return report('refused', [], [`PATH was not set (${why(error)})`])
  }
}

/** A probed Node, or null when the path is no file, cannot start, or does not answer the probe (find-node.sh skips it so). */
async function probe($: EngineInterface, path: string): Promise<ProbedNode | null> {
  if ((await look($, path)).kind !== 'file') return null
  try {
    const r = await $.process.run([path, '-p', NODE_PROBE], { timeoutMs: PROBE_TIMEOUT_MS })
    return r.exitCode === 0 ? parseProbe(path, r.stdout) : null
  } catch {
    return null
  }
}

/**
 * A Node as find-node.sh _pn_run picks one: the candidates in order (nodeCandidates), each made absolute from cwd, the
 * session folder (absolutePath), and probed once, stopping at the first in range whose ABI is want, or at the first in
 * range when want is null; fnm last, asked by major from fnmTop down to the bottom of the range. chooseNode decides over
 * what was probed. deps passes the stamped ABI and its range, as pick_node_native; the shims and rules pass no ABI, a
 * range with no top and the top of the deps range for fnm, as install-rules.sh called pick_node 18 (find-node.sh asks fnm
 * from NATIVE_MAX down when MAX is not given).
 */
export async function findNode(
  $: EngineInterface,
  os: string,
  dirs: readonly string[],
  want: string | null,
  range: { min: number; max: number },
  cwd: string,
  fnmTop: number,
): Promise<ProbedNode | null> {
  const probed: ProbedNode[] = []
  const found = (): boolean => {
    const n = chooseNode(probed, want, range)
    return n !== null && (!want || n.abi === want)
  }
  const nvm = nvmRoot(os, { nvmDir: await $.env.get('NVM_DIR'), nvmHome: await $.env.get('NVM_HOME'), home: await homeOrNull($) })
  const candidates = nodeCandidates({
    os,
    pathNode: await firstFile($, os, dirs, nodeExe(os)),
    programFiles: await $.env.get('ProgramFiles'),
    // WHY the literal name: the host answers $.env.get only for a name the module spells out. find-node.sh reads this
    // variable too (set, even empty, it replaces the fixed candidates), so the mod and the launchers look in one place.
    candidates: await $.env.get('THREEP_NODE_CANDIDATES'),
    nvm,
    nvmVersions: nvm === null ? [] : await folderNames($, nvm),
  }).map((c) => absolutePath(os, cwd, c))
  for (const path of candidates) {
    const p = await probe($, path)
    if (p !== null) probed.push(p)
    if (found()) return chooseNode(probed, want, range)
  }
  const fnm = await firstFile($, os, dirs, os === 'win32' ? 'fnm.exe' : 'fnm')
  for (let major = fnmTop; fnm !== null && major >= range.min; major--) {
    let at = ''
    try {
      const r = await $.process.run([fnm, ...fnmArgs(major)], { timeoutMs: PROBE_TIMEOUT_MS })
      const out = r.stdout.trim()
      // fnm prints an absolute path; it is made absolute anyway, as every candidate is (absolutePath).
      if (r.exitCode === 0 && out !== '') at = absolutePath(os, cwd, out)
    } catch {
      // fnm could not answer for this major: no Node of it, as find-node.sh reads the same failure.
    }
    if (at === '' || candidates.includes(at) || probed.some((p) => p.path === at)) continue
    const p = await probe($, at)
    if (p !== null) probed.push(p)
    if (found()) break
  }
  return chooseNode(probed, want, range)
}

/**
 * npm for the picked Node. win32: [node.exe, npm-cli.js beside it] (npmCliBeside says why). POSIX: the first npm on PATH
 * with the Node's own folder first, as `command -v npm` found it in ensure-deps.sh after it put that folder first, run
 * by its path. dirs and the path of the Node are absolute (absolutePath), so the npm the steps run with cwd DATA is the
 * one found here, and its #!/usr/bin/env node line starts the picked Node, whose folder comes first on the PATH of the
 * steps (TRDD-P0F9IGRW Plan v2 item 14, proposal 5). null when none is there.
 */
async function findNpm($: EngineInterface, os: string, node: ProbedNode, dirs: readonly string[]): Promise<string[] | null> {
  if (os === 'win32') {
    const cli = npmCliBeside(node.path)
    return (await look($, cli)).kind === 'file' ? [node.path, cli] : null
  }
  const npm = await firstFile($, os, [dirOf(os, node.path), ...dirs], 'npm')
  return npm === null ? null : [npm]
}

/** One script of the install lock (DEPS_LOCK_TAKE, DEPS_LOCK_FREE) with the picked Node: its answer, or why it failed. */
async function lockScript($: EngineInterface, node: string, script: string, args: readonly string[]): Promise<{ token: string | null; notes: string[] } | { why: string }> {
  try {
    const r = await $.process.run([node, '-e', script, ...args], { timeoutMs: LOCK_TIMEOUT_MS })
    if (r.exitCode !== 0) return { why: r.stderr === '' ? `exit ${r.exitCode}` : r.stderr }
    const answer: unknown = JSON.parse(r.stdout)
    const o = typeof answer === 'object' && answer !== null ? (answer as Record<string, unknown>) : {}
    return { token: typeof o.token === 'string' ? o.token : null, notes: Array.isArray(o.notes) ? o.notes.map(String) : [] }
  } catch (error) {
    return { why: why(error) }
  }
}

/**
 * deps: installs the declared extra dependencies into DATA as scripts/ensure-deps.sh did, and only when a check file is
 * missing, the Node ABI changed or the manifests changed. It picks a Node (the stamped ABI first), takes the install lock
 * (DEPS_LOCK_TAKE, polling while another session holds it, for lockWaitMs at most; interactive is true when the setup
 * runs from a timer, false when it runs inside the session.start hook), looks again (the holder it waited for may
 * have done the job), copies the manifests, runs each step through the step runner (DEPS_STEP_RUN) with that Node's
 * folder first on PATH, writes the two stamps only when every step exited 0 and every check file is there, and frees
 * the lock (DEPS_LOCK_FREE). What the lock scripts note (a stale lock broken, a lock left at release) goes to the
 * detail.
 */
export async function runDeps($: EngineInterface, ctx: SetupContext, enabled: boolean, interactive: boolean): Promise<SetupReport> {
  const report = reporter('deps')
  if (!enabled) return report('off')
  const { config, os, root, data } = ctx
  const deps = config.deps
  // Every decision but an install ends the function here; an install reaching one of these calls is a bug, so it throws.
  const settled = (d: DepsDecision): SetupReport => {
    if (d.kind === 'install') throw new Error('plugin-setup: an install was decided where none can be')
    return d.kind === 'off' ? report('off') : d.kind === 'none' ? report('none', [], [d.why]) : report(d.kind, [d.line])
  }
  const bare = { config, enabled, os, root, data, manifestDeps: [] as readonly string[], node: null, npm: false, stamps: { abi: null, lock: null }, lockStamp: '', present: new Set<string>() }
  if (deps === null || data === null) return settled(depsDecision(bare))
  const manifests = deps.manifests.map((m) => joinPath(os, root, m))
  const firstText = await textOrNull($, manifests[0] ?? '')
  const manifestDeps = firstText === null ? null : manifestDepNames(firstText)
  // WHY before any Node is probed: depsDecision refuses a manifest before it looks at the Node, so no process runs for it.
  const early = depsDecision({ ...bare, manifestDeps })
  if (early.kind === 'refused') return settled(early)
  const bytes: Uint8Array[] = []
  for (const m of manifests) {
    try {
      bytes.push(await bytesOf($, m))
    } catch (error) {
      return report('refused', [manifestLine(config, m, why(error))])
    }
  }
  const abiFile = joinPath(os, data, deps.abiStamp)
  const lockFile = joinPath(os, data, deps.lockStamp)
  const readStamps = async (): Promise<{ abi: string | null; lock: string | null }> => ({ abi: await textOrNull($, abiFile), lock: await textOrNull($, lockFile) })
  const readChecks = async (): Promise<{ present: Set<string> } | { line: string }> => {
    const present = new Set<string>()
    for (const p of deps.packages) {
      const path = joinPath(os, data, p.check)
      const l = await look($, path)
      // WHY a refusal stops (TRDD-P0F9IGRW Plan v2 item 14): counted as missing, a check file the host refuses would be
      // reinstalled at every session start and never stamped.
      if (l.kind === 'refused') return { line: lookLine(config, path, l.why, 'nothing was installed') }
      if (l.kind === 'file') present.add(p.check)
    }
    return { present }
  }
  const stamps = await readStamps()
  // WHY before any Node is probed: a refused check file stops the function, so no process runs for it.
  const checks = await readChecks()
  if ('line' in checks) return report('failed', [checks.line])
  const hostPath = (await $.env.get('PATH')) ?? ''
  // WHY absolute (TRDD-P0F9IGRW Plan v2 item 14, proposal 5): absolutePath in logic.ts says why.
  const dirs = pathDirs(os, hostPath).map((d) => absolutePath(os, ctx.cwd, d))
  const node = await findNode($, os, dirs, stampValue(stamps.abi), deps.node, ctx.cwd, deps.node.max)
  const npm = node === null ? null : await findNpm($, os, node, dirs)
  const inputs = { ...bare, manifestDeps, node, npm: npm !== null, stamps, lockStamp: manifestStamp(bytes), present: checks.present }
  const decision = depsDecision(inputs)
  if (decision.kind !== 'install') return settled(decision)
  // depsDecision installs only with npm found: this cannot fail, and is written out so no install runs a wrong argv.
  if (npm === null) throw new Error('plugin-setup: depsDecision decided an install with no npm')
  const picked = decision.node.path
  const lockDir = decision.lockDir
  // WHY CLAUDE_PID: the owner record names the Claude Code process of this session, which outlives the script that takes
  // the lock; a lock whose session and step runner both no longer run is broken at once (DEPS_LOCK_TAKE says why).
  const pid = ctx.env?.CLAUDE_PID ?? ''
  const lockNotes: string[] = []
  const withNotes = (r: SetupReport): SetupReport => (lockNotes.length === 0 ? r : { ...r, detail: [...r.detail, ...lockNotes.map((n) => `lock: ${n}`)] })
  let token = ''
  let waited = 0
  // WHY lockWaitMs and not deps.lock.waitMs (TRDD-NE28T28O): a session that is not interactive runs this inside its
  // session.start hook, whose 10 s budget counts every $.clock.sleep below; with the whole 60 s wait, Claude Code skipped
  // the hook at about 12 s and this function never said why it installed nothing. AWAITED_LOCK_WAIT_MS says what was
  // measured, and that an interactive session, which runs it from a timer, waits the whole deps.lock.waitMs.
  const waitMs = lockWaitMs(deps.lock.waitMs, interactive)
  for (;;) {
    const taken = await lockScript($, picked, DEPS_LOCK_TAKE, [lockDir, pid, String(deps.lock.staleMs)])
    if ('why' in taken) return withNotes(report('failed', [lockFailLine(config, lockDir, taken.why)]))
    lockNotes.push(...taken.notes)
    if (taken.token !== null) {
      token = taken.token
      break
    }
    if (waited >= waitMs) return withNotes(report('busy', [lockGiveUpLine(config, lockDir, waitMs)]))
    await $.clock.sleep(LOCK_POLL_MS)
    waited += LOCK_POLL_MS
  }

  let done: SetupReport
  let freed: { token: string | null; notes: string[] } | { why: string }
  try {
    done = await (async (): Promise<SetupReport> => {
      const again = await readChecks()
      if ('line' in again) return report('failed', [again.line])
      const recheck = depsDecision({ ...inputs, stamps: await readStamps(), present: again.present })
      if (recheck.kind !== 'install') return report('none', [], [`another session installed them while this one waited: ${recheck.kind === 'none' ? recheck.why : recheck.kind}`])
      for (const c of decision.copy) {
        try {
          await $.fs.write(c.to, await $.fs.read(c.from))
        } catch (error) {
          return report('failed', [copyLine(config, c.from, c.to, why(error))])
        }
      }
      const env = { ...(ctx.env ?? {}), PATH: pathWith(os, decision.pathFirst, hostPath) }
      let failed: { step: number; exit: number | null } | null = null
      let stderr = ''
      let lost = false
      for (const [i, s] of decision.steps.entries()) {
        try {
          // Each step runs through the step runner (DEPS_STEP_RUN), which checks the lock and names its own pid in the
          // owner record while the step runs: that pid, not the session's alone, says whether the step still writes.
          const r = await $.process.run([picked, '-e', DEPS_STEP_RUN, lockDir, token, ...stepArgv(s.argv, picked, npm)], { cwd: s.cwd, env, timeoutMs: LONG_TIMEOUT_MS })
          if (r.exitCode === LOCK_LOST && r.stderr === depsLostText(lockDir)) {
            lost = true
            break
          }
          if (r.exitCode !== 0) {
            failed = { step: i, exit: r.exitCode }
            stderr = r.stderr
            break
          }
        } catch (error) {
          failed = { step: i, exit: null }
          stderr = why(error)
          break
        }
      }
      // The lock was broken and taken by another session: what is installed now is its work, so nothing is stamped here.
      if (lost) return report('failed', [depsLockLostLine(config, lockDir)])
      // A check file the host refuses now stops with a line and nothing is stamped. WHY both lines after a failed step
      // (TRDD-P0F9IGRW change C, item 5): the step and the refused check file are two faults to fix, and the step line
      // says nothing about the check files, so the refusal is not implied by it; the step line comes first.
      const after = await readChecks()
      if ('line' in after && failed === null) return report('failed', [after.line])
      const outcome = installOutcome(config, decision, failed, 'line' in after ? new Set<string>() : after.present)
      if (!outcome.ok) return report('failed', 'line' in after ? [outcome.line, after.line] : [outcome.line], stderr === '' ? [] : [stderr])
      for (const s of outcome.stamps) {
        try {
          await $.fs.write(s.file, s.text)
        } catch (error) {
          return report('failed', [stampLine(config, s.file, why(error))])
        }
      }
      return report('installed', [], [`installed with ${picked} (Node ABI ${decision.node.abi}): ${decision.reasons.join('; ')}`])
    })()
  } finally {
    // WHY in finally: a lock left behind keeps every later session out until it is stale (DEPS_LOCK_TAKE says when).
    freed = await lockScript($, picked, DEPS_LOCK_FREE, [lockDir, token])
  }
  if ('why' in freed) return withNotes({ ...done, lines: [...done.lines, unlockLine(config, lockDir, freed.why)] })
  lockNotes.push(...freed.notes)
  return withNotes(done)
}
