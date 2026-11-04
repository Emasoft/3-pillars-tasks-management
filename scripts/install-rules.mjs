// SessionStart installer of the 3-pillars rules and references (TRDD-GPKCJ7PG; contract: migration plan
// design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md section 4).
// Plain Node ESM with no npm dependency: it runs in parallel with ensure-deps.sh, before anything is installed.
// rules/*.md go to <config dir>/rules/ (CLAUDE_CONFIG_DIR, else ~/.claude), rules/references/*.md to
// <CLAUDE_PLUGIN_DATA>/rules-reference/. Every installed
// file starts at byte 0 with this plugin marker line, which carries the sha256 of the bytes after it, so an edit is
// detectable without a separate record. Prints ONE JSON object on stdout and always exits 0: a SessionStart hook that
// exits 0 shows nothing written to stderr, so every backup, refusal and error goes into the JSON.
import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import crypto from "node:crypto"
import { fileURLToPath } from "node:url"

export const PLUGIN = "3-pillars-tasks-management"
export const MARKER_RE = /^<!-- 3-pillars-tasks-management:installed-rule version=(\S+)(?: sha256=([0-9a-f]{64}))? -->$/
// The janitor rule-stamp regex, as in ai-maestro-janitor scripts/lib/rules_installer.py L75 (split_stamp).
const JANITOR_STAMP_RE = /^<!--\s*ai-maestro-janitor:rule-stamp\s+version=(\S+)\s*-->$/
// Built from pieces so that no file of this plugin carries the literal janitor marker string, which the 3.8.x
// janitor (_remove_janitor_rules_in) deletes on sight.
const JANITOR_MARKER = ["ai-maestro-janitor", "installed-rule"].join(":")
// The three rules the 3.8.x janitor also installs. It overwrites a same-named file with any foreign first line on
// every SessionStart, so writing them while it is installed would only start a rewrite war (plan section 4, point 1).
export const CONTESTED = new Set(["prrd-design-rules.md", "trdd-design-tasks.md", "universal-kanban.md"])
// D7 is open (card TRDD-53GAE0MO GOAL line): the takeover list is EMPTY, these user files are never written.
export const NEVER = new Set(["governance-trdd-kanban.md", "trdd-read-whole-card.md", "governance-trdd-kanban-full.md"])
const JANITOR_SAFE = [3, 9, 0, null] // the 3.9.0 release; null = no prerelease, so 3.9.0-beta sorts below it
const LOCK_NAME = ".rules-install.lock" // not ensure-deps.sh .install.lock: the two hooks run in parallel
const NOTICES_NAME = ".rules-install-notices.json"
// A lock older than this is stale even when its pid looks alive (a pid can be reused): 6x the 20 s timeout of the
// SessionStart hook in hooks/hooks.json, so a live holder, which the harness kills at 20 s, never reaches it.
const LOCK_STALE_MS = 120 * 1000
// Records the plugin version at which the harness skip was last shown to the USER (round 2 R3).
const HARNESS_NOTICE_NAME = ".rules-install-harness-skip.json"
// Records the plugin version at which a gate that cannot be decided was last shown to the USER (round 3 I2).
const GATE_NOTICE_NAME = ".rules-install-gate-undecided.json"
// Same record for the presence test: the plugin-at-user-scope state could not be told (the rules are then not written).
const PRESENCE_NOTICE_NAME = ".rules-install-presence-undecided.json"
// Same record for the stray cache copy (a cache copy that installed_plugins.json does not name; see isStrayCacheCopy).
const STRAY_NOTICE_NAME = ".rules-install-stray-cache-copy.json"
// pid + random: two installers starting in the same millisecond never pick the same temp or stale-lock name.
const uniq = () => `${process.pid}-${crypto.randomBytes(4).toString("hex")}`

export const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex")

// First line (without a trailing CR) and the raw bytes after the first LF, no line-ending normalisation.
export function splitFirstLine(buf) {
  const i = buf.indexOf(0x0a)
  if (i < 0) return { first: buf.toString("utf8").replace(/\r$/, ""), body: Buffer.alloc(0) }
  return { first: buf.subarray(0, i).toString("utf8").replace(/\r$/, ""), body: buf.subarray(i + 1) }
}

export function parseOwnMarker(buf) {
  const { first, body } = splitFirstLine(buf)
  const m = MARKER_RE.exec(first)
  return m ? { version: m[1], hash: m[2] || null, body } : null
}

// Semver 2.0 over the WHOLE string (round 3 I3): optional v, three numeric parts, optional -prerelease, optional +build,
// nothing else. The 0.1.0 regex was anchored only at the start, so "3.9.0.1" or "3.9.0-beta" read as 3.9.0 and opened
// the janitor gate. Returns [major, minor, patch, prerelease identifiers or null]; null when unparsable, which every
// caller treats as "cannot tell" (the gate closes, an own copy counts as older). Build metadata is dropped: it never orders.
export function parseSemver(v) {
  const id = "[0-9A-Za-z-]+"
  const m = new RegExp(`^v?(\\d+)\\.(\\d+)\\.(\\d+)(?:-(${id}(?:\\.${id})*))?(?:\\+${id}(?:\\.${id})*)?$`).exec(String(v ?? ""))
  return m ? [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? null : m[4].split(".")] : null
}
// Numeric order, never text order (3.10.0 > 3.9.0). A prerelease sorts BELOW its release (3.9.0-beta < 3.9.0, so a beta
// janitor keeps the gate closed); two prereleases compare identifier by identifier, numeric below alphanumeric (semver 11).
export function cmpSemver(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1
  const pa = a[3] ?? null
  const pb = b[3] ?? null
  if (pa === null || pb === null) return pa === pb ? 0 : pa === null ? 1 : -1
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if (pa[i] === undefined) return -1
    if (pb[i] === undefined) return 1
    const na = /^\d+$/.test(pa[i])
    const nb = /^\d+$/.test(pb[i])
    if (na && nb) { if (Number(pa[i]) !== Number(pb[i])) return Number(pa[i]) < Number(pb[i]) ? -1 : 1 } else if (na !== nb) return na ? -1 : 1
    else if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1
  }
  return 0
}

// The one path normaliser used for EVERY comparison: expand ~, resolve, realpath when it exists. The ~/ form is
// only what is written into rule text, never what is compared (a ~/ copy must equal an absolute DATA dir).
export function normalize(p, home) {
  let s = String(p)
  if (s === "~") s = home
  else if (s.startsWith("~/")) s = path.join(home, s.slice(2))
  s = path.resolve(s)
  try { return fs.realpathSync(s) } catch { return s }
}

// The Claude config dir (round 3 I1). Claude Code keeps settings, rules/ and plugins/ (installed_plugins.json and the
// plugin DATA dirs) under CLAUDE_CONFIG_DIR when it is set, else under ~/.claude. Writing ~/.claude/rules under a moved
// config dir would install rules Claude Code never loads, and reading ~/.claude/plugins would gate on the wrong list.
// The default is not realpathed, so it stays the path the USER knows.
export function configDir(env, home) {
  const raw = String(env.CLAUDE_CONFIG_DIR || "").trim()
  return raw ? normalize(raw, home) : path.join(home, ".claude")
}

// The DATA dir as written into the rules: ~/<rel> when it lies under HOME, else absolute.
export function shownDataDir(dataNorm, home) {
  const rel = path.relative(normalize(home, home), dataNorm)
  return rel && !rel.startsWith("..") && !path.isAbsolute(rel) ? `~/${rel.split(path.sep).join("/")}` : dataNorm
}

// The DATA dirs a substituted copy names in its <DATA>/rules-reference/ pointers.
export function namedDataDirs(text) {
  const out = new Set()
  for (const m of text.matchAll(/([^\s`\x27"()<>]+)\/rules-reference\//g)) out.add(m[1])
  return [...out]
}

export function localStamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0")
  const off = -d.getTimezoneOffset()
  const sign = off >= 0 ? "+" : "-"
  const a = Math.abs(off)
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${sign}${p(Math.floor(a / 60))}${p(a % 60)}`
}

// <name>.bak-<ts> in the same directory (no .md suffix, never loaded as a rule), created exclusively. Skipped when
// an existing <name>.bak* already holds these exact bytes. The backup is read back and compared before returning,
// so a caller that overwrites or removes the original afterwards can never lose the edit.
export function backupFile(file, cur) {
  const dir = path.dirname(file)
  const name = path.basename(file)
  for (const e of fs.readdirSync(dir)) {
    if (!e.startsWith(`${name}.bak`)) continue
    const p = path.join(dir, e)
    try { if (fs.statSync(p).isFile() && fs.readFileSync(p).equals(cur)) return { path: p, deduped: true } } catch { /* unreadable: not a match */ }
  }
  const base = path.join(dir, `${name}.bak-${localStamp()}`)
  for (let n = 1; n < 100; n++) {
    const p = n === 1 ? base : `${base}-${n}`
    try {
      fs.writeFileSync(p, cur, { flag: "wx" })
    } catch (e) {
      if (e.code === "EEXIST") continue
      throw e
    }
    if (!fs.readFileSync(p).equals(cur)) throw new Error(`backup ${p} does not read back identical`)
    return { path: p, deduped: false }
  }
  throw new Error(`no free backup name for ${file}`)
}

// Temp file in the same directory + rename: a reader never sees a half-written rule. mode, when given, is set on the temp
// file BEFORE the rename (writeFileSync honours the umask), so a shim is never visible without its execute bits.
export function atomicWrite(file, buf, mode) {
  const tmp = `${file}.tmp-${uniq()}`
  fs.writeFileSync(tmp, buf, { flag: "wx" })
  try {
    if (mode !== undefined) fs.chmodSync(tmp, mode)
    fs.renameSync(tmp, file)
  } catch (e) { try { fs.unlinkSync(tmp) } catch { /* already gone */ } throw e }
}

// DATA-dir tool shims. WHY: bin/ commands sit under the versioned plugin cache dir, which moves on every update, and an
// agent without the tools on PATH (the janitor first of all) needs a FROZEN path: <CLAUDE_PLUGIN_DATA>/bin/<tool>. Each
// shim bakes the resolved plugin root and execs that launcher. A dev (--plugin-dir) and a marketplace install have
// different DATA dirs, so the two never rewrite each other's shims (no ping-pong).
export const SHIM_MARKER = `# ${PLUGIN}:data-bin-shim`
const BAKED_ROOT = "# baked-root="
// Single-quoted for bash: a path with spaces, $, backticks or quotes is taken literally.
const shq = (s) => `'${String(s).split("'").join("'\\''")}'`

export function shimText(root, name, version, dataDir) {
  const launcher = path.join(root, "bin", name)
  return [
    "#!/usr/bin/env bash",
    `${SHIM_MARKER} version=${version}`,
    `${BAKED_ROOT}${JSON.stringify(root)}`,
    `# Frozen path to the ${name} launcher of ${PLUGIN}, rewritten by scripts/install-rules.mjs at SessionStart; do not edit.`,
    `launcher=${shq(launcher)}`,
    // Our own DATA dir, exported over any inherited value: a janitor hook (a Python subprocess) runs with the JANITOR's
    // CLAUDE_PLUGIN_DATA, and the launcher would take NODE_PATH and .node-abi from it.
    `export CLAUDE_PLUGIN_DATA=${shq(dataDir)}`,
    // Fail fast instead of guessing another version in the plugin cache: a guess could run a version nobody installed.
    'if [ ! -f "$launcher" ] || [ ! -x "$launcher" ]; then',
    `  printf '%s\\n' "${PLUGIN}: $launcher is missing (the plugin was updated or removed); start a new Claude Code session to refresh this shim" >&2`,
    "  exit 2",
    "fi",
    // exec: the exit status and signals of the launcher reach the caller unchanged.
    'exec "$launcher" "$@"',
    "",
  ].join("\n")
}

// { version, root } when the marker is in the first lines, else null (a file without it is never touched).
export function parseShim(buf) {
  const lines = buf.subarray(0, 8192).toString("utf8").split(/\r?\n/).slice(0, 5)
  const m = lines.find((l) => l === SHIM_MARKER || l.startsWith(`${SHIM_MARKER} `))
  if (m === undefined) return null
  const v = / version=(\S+)/.exec(m)
  let root = null
  const r = lines.find((l) => l.startsWith(BAKED_ROOT))
  if (r) { try { root = JSON.parse(r.slice(BAKED_ROOT.length)) } catch { /* unreadable: treated as gone */ } }
  return { version: v ? v[1] : null, root: typeof root === "string" ? root : null }
}

// Writes <DATA>/bin/<tool> for every executable regular file in <root>/bin. Downgrade guard (same reason as the rules'
// older-copy check): every /clear re-runs SessionStart, so a session started before a plugin update would re-point the
// shim at the old cache dir, which Claude Code later deletes. An existing shim is therefore rewritten only when the
// session's version is newer, its baked root is gone, or it is the same version at the same root (a repair); an older
// session leaves it. A stale marked shim (tool gone from <root>/bin) is removed under the same guard; this also cleans a
// <tool>.tmp-* left by a crashed write, which is why the marker decides, not the name. Unmarked files are never touched.
export function installShims(root, dataNorm, version, semver) {
  const res = []
  const realRoot = fs.realpathSync(root)
  const binSrc = path.join(realRoot, "bin")
  const binDst = path.join(dataNorm, "bin")
  let tools = []
  try {
    tools = fs.readdirSync(binSrc).filter((n) => {
      if (n.startsWith(".")) return false
      try { const st = fs.statSync(path.join(binSrc, n)); return st.isFile() && (st.mode & 0o111) !== 0 } catch { return false }
    }).sort()
  } catch (e) { if (e.code !== "ENOENT") throw e }
  if (tools.length) fs.mkdirSync(binDst, { recursive: true })
  // Newer = the shim's baked version is above ours (an unparsable one counts as older); gone = its root left the disk.
  const judge = (s) => {
    const sv = s.version ? parseSemver(s.version) : null
    return { newer: !!sv && cmpSemver(sv, semver) > 0, older: !sv || cmpSemver(sv, semver) < 0, gone: !s.root || !fs.existsSync(s.root) }
  }
  const readDest = (dest) => {
    let st
    try { st = fs.lstatSync(dest) } catch (e) { if (e.code === "ENOENT") return null; throw e }
    if (!st.isFile()) return { st, buf: null, shim: null }
    const buf = fs.readFileSync(dest)
    return { st, buf, shim: parseShim(buf) }
  }
  for (const name of tools) {
    const dest = path.join(binDst, name)
    try {
      const want = Buffer.from(shimText(realRoot, name, version, dataNorm))
      const cur = readDest(dest)
      if (cur) {
        if (!cur.buf) { res.push({ action: "left", file: dest, why: "not a regular file" }); continue }
        if (!cur.shim) { res.push({ action: "left", file: dest, why: "no shim marker" }); continue }
        if (cur.buf.equals(want) && (cur.st.mode & 0o777) === 0o755) { res.push({ action: "unchanged", file: dest }); continue }
        const j = judge(cur.shim)
        const same = !j.older && !j.newer && cur.shim.root === realRoot
        if (!j.gone && !same && !j.older) { res.push({ action: "left", file: dest, why: `version ${cur.shim.version} at another existing root` }); continue }
      }
      atomicWrite(dest, want, 0o755)
      res.push({ action: "written", file: dest })
    } catch (e) { res.push({ action: "error", file: dest, why: e.message }) }
  }
  let present = []
  try { present = fs.readdirSync(binDst).sort() } catch (e) { if (e.code !== "ENOENT") throw e }
  for (const name of present) {
    if (tools.includes(name)) continue
    const dest = path.join(binDst, name)
    try {
      const cur = readDest(dest)
      if (!cur) continue
      if (!cur.shim) { res.push({ action: "left", file: dest, why: cur.buf ? "no shim marker" : "not a regular file" }); continue }
      const j = judge(cur.shim)
      if (j.newer && !j.gone) { res.push({ action: "left", file: dest, why: `stale here but written by newer version ${cur.shim.version}` }); continue }
      fs.unlinkSync(dest)
      res.push({ action: "removed", file: dest })
    } catch (e) { res.push({ action: "error", file: dest, why: e.message }) }
  }
  return res
}

// installShims with any throw turned into one error entry, so the shims never stop the rules (or the harness skip).
function runShims(root, dataNorm, version, semver) {
  try { return installShims(root, dataNorm, version, semver) } catch (e) { return [{ action: "error", file: path.join(dataNorm, "bin"), why: e.message }] }
}

// errors: for the USER message on EVERY session (a broken frozen path is worth repeating). ctx: one session line, only
// when something was written, removed, left or failed; an all-unchanged run says nothing, so a quiet SessionStart stays quiet.
function shimReport(shims, dataNorm) {
  const errors = shims.filter((r) => r.action === "error").map((r) => `error on shim ${r.file}: ${r.why}`)
  const parts = []
  for (const a of ["written", "removed"]) {
    const l = shims.filter((r) => r.action === a)
    if (l.length) parts.push(`${a} ${l.map((r) => path.basename(r.file)).join(", ")}`)
  }
  for (const r of shims) if (r.action === "left" || r.action === "error") parts.push(`${r.action} ${path.basename(r.file)} (${r.why})`)
  return { errors, ctx: parts.length ? `tool shims in ${path.join(dataNorm, "bin")}: ${parts.join(", ")}` : null }
}
// The janitor harness signal, the same as ai-maestro-janitor scripts/lib/state.py:1124 in_ai_maestro_agent_env
// (called by scripts/lib/harness_backend.py:414 is_harness_session, used at scripts/hooks/on-session-start.py:957
// to skip its user-scope rule installer): AIMAESTRO_AGENT or THIS_IS_AIMAESTRO truthy, or AMP_AGENT_ID or AID_AUTH set.
// Returns the NAME of the variable that marks the session (round 2 R3: the skip notice names it), or null.
export function isHarnessSession(env) {
  for (const n of ["AIMAESTRO_AGENT", "THIS_IS_AIMAESTRO"]) if (["1", "true", "yes", "on"].includes(String(env[n] || "").trim().toLowerCase())) return n
  return ["AMP_AGENT_ID", "AID_AUTH"].find((n) => String(env[n] || "").trim() !== "") || null
}

// Strict JSON read for both files this installer judges (installed_plugins.json, settings.json), strict on purpose so that it
// agrees with the janitor's reading (proposed jointly with its session on 2026-11-04; pending the owner's approval): the bytes
// must be valid UTF-8 (fatal: true; an invalid byte is CANNOT TELL, never a repaired text), a leading BOM is not JSON
// (ignoreBOM: true keeps U+FEFF in the string, where JSON.parse rejects it; TextDecoder strips a BOM by default and the file
// would then parse), and NaN and Infinity are not JSON (JSON.parse rejects them). Returns { value } or { why, missing }.
// accepted divergence: Python refuses nesting deeper than about 1000 levels and Node does not; Claude Code never writes such a file
function readJsonStrict(file) {
  try { return { value: JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(fs.readFileSync(file))) } } catch (e) {
    if (e.code === "ENOENT") return { why: `${file} is missing`, missing: true }
    if (e instanceof SyntaxError) return { why: `${file} is not JSON` }
    if (e.code === "ERR_ENCODING_INVALID_ENCODED_DATA") return { why: `${file} is not valid UTF-8` }
    return { why: `${file} is unreadable (${e.code || e.message})` }
  }
}

// Reads <cfg>/plugins/installed_plugins.json ONCE per session. The presence gate and the janitor gate both judge this one
// parsed object, so they can never disagree about the state of the file. Returns { file, plugins } for a usable list, else
// { file, plugins: null, why, missing } (missing: the file does not exist, which is the normal state of a fresh host).
// cfg is the Claude config dir from configDir() (round 3 I1): CLAUDE_CONFIG_DIR moves plugins/ with it.
export function readInstalledPlugins(cfg) {
  const file = path.join(cfg, "plugins", "installed_plugins.json")
  const bad = (why, missing = false) => ({ file, plugins: null, why, missing })
  const r = readJsonStrict(file)
  if (!("value" in r)) return bad(r.why, r.missing === true)
  const j = r.value
  const plugins = j && j.plugins
  if (!plugins || typeof plugins !== "object" || Array.isArray(plugins)) return bad(`${file} has no "plugins" object`)
  // WHY exactly the JSON number 2: a future installed_plugins.json schema must fail closed, the same way in this plugin and
  // in ai-maestro-janitor (proposed jointly with its session on 2026-11-04; pending the owner's approval). Not quiet: only a
  // missing file is. A missing version, "2", 3 and null all fail. JSON.parse reads 2.0 as 2, so 2.0 is accepted here; the
  // janitor was asked to accept 2.0 too.
  if (j.version !== 2) return bad(`${file} has schema version ${j.version === undefined ? "missing" : JSON.stringify(j.version)}, expected 2`)
  return { file, plugins }
}

// Open when no USER-scope ai-maestro-janitor entry exists in the list, or every one is >= 3.9.0. Project-scope entries write
// their own project .claude/rules, not the user rules dir, so they do not count. FAIL CLOSED (round 2 R2): a janitor key
// whose value is not a list, or a user-scope version that is not semver, closes the gate. Reading "cannot tell" as "janitor
// absent" would write the three rules under a 3.8.x janitor and start the rewrite war the gate exists to prevent. cannotTell
// marks those closures apart from a plain old janitor (round 3 I2): they are a defect the USER must hear about, an old
// janitor is not. list is the usable result of readInstalledPlugins (the caller reaches this only when the presence gate
// already read the list, so an unusable file never gets here).
export function janitorGate({ file, plugins }) {
  const closed = (why) => ({ open: false, janitorOld: false, cannotTell: true, why: `${why}, so whether a 3.8.x ai-maestro-janitor is installed cannot be told (fail closed)` })
  const versions = []
  for (const [k, v] of Object.entries(plugins)) {
    if (!k.startsWith("ai-maestro-janitor@")) continue
    if (!Array.isArray(v)) return closed(`${file} entry ${k} is not a list`)
    for (const e of v) if (e && e.scope === "user") versions.push(e.version === undefined || e.version === null ? null : String(e.version)) // null: no version at all, said as "has no version"
  }
  if (versions.length === 0) return { open: true, why: "ai-maestro-janitor is not installed at user scope" }
  const noVersion = versions.includes(null)
  const bad = versions.filter((v) => v !== null && !parseSemver(v))
  if (noVersion || bad.length) {
    const parts = []
    if (noVersion) parts.push("ai-maestro-janitor is installed at user scope and has no version")
    // Quoted with JSON.stringify so that an empty string shows as "" and not as a blank in the sentence.
    if (bad.length) parts.push(`ai-maestro-janitor ${bad.map((v) => JSON.stringify(v)).join(", ")} is installed at user scope with a version that is not semver`)
    return closed(parts.join("; "))
  }
  const old = versions.filter((v) => cmpSemver(parseSemver(v), JANITOR_SAFE) < 0)
  if (old.length) return { open: false, janitorOld: true, cannotTell: false, why: `ai-maestro-janitor ${old.join(", ")} is installed at user scope (< 3.9.0)` }
  return { open: true, why: `ai-maestro-janitor ${versions.join(", ")} (>= 3.9.0)` }
}

// PRESENCE GATE: the rules go into the USER rules dir, so they are written only while this plugin is installed at USER
// scope, enabled, and this running copy is that install. WHY: the SessionStart hook also runs for a project-scope,
// local-scope or --plugin-dir install, and the ai-maestro-janitor (from 3.9.0) takes the rule files back whenever this
// plugin is not present at user scope; without this test the two would rewrite the same files on every session (a
// ping-pong). A user-scope key with no enabledPlugins entry is CANNOT TELL (a defect worth reporting), not a silent default:
// it means installed_plugins.json and settings.json disagree about a plugin Claude Code installed, so neither file can be
// trusted to say whether the plugin is switched on, and guessing either way would write or withhold the rules wrongly.
// The test and its order are proposed jointly with the ai-maestro-janitor session on 2026-11-04 for its 3.9.0; pending the owner's approval:
//   1. installed_plugins.json missing, unreadable, not valid UTF-8, not JSON, no "plugins" object, "plugins" not an object, or a top-level "version" that is not the JSON number 2: CANNOT TELL.
//   2. a key starting "<PLUGIN>@" whose value is not a list: CANNOT TELL.
//   3. no such key holds an element of scope "user": ABSENT, WITHOUT reading settings.json (after an uninstall the entry is
//      gone and that answer must not depend on settings.json).
//   4. only then settings.json, judged over the user-scope matching keys only: some enabledPlugins[key] === true is PRESENT;
//      every one exactly false is ABSENT; anything else (settings missing, unreadable, not valid UTF-8, not JSON, not an object,
//      enabledPlugins missing or not an object, a key unlisted or non-boolean) is CANNOT TELL.
// CANNOT TELL: nothing is written and the USER is told (a defect), except for a MISSING list (quiet and it clears the record:
// fresh host, CI, a --plugin-dir session). installPaths and enabledUser ({ key, version, installPath } of the user-scope elements
// of the keys that are exactly true in enabledPlugins) are for the self check (a disabled key's element never
// makes a copy "self") and the old-session test of the stray-cache check; allPaths are the installPath values of every element
// of every scope of every matching key, for the stray-cache test.
// list is the result of readInstalledPlugins; cfg is the Claude config dir from configDir().
export function presenceGate(cfg, list) {
  const settingsFile = path.join(cfg, "settings.json")
  const cannot = (why, quiet = false) => ({ state: "cannotTell", quiet, why: `${why}, so whether ${PLUGIN} is installed at user scope cannot be told (fail closed)` })
  if (!list.plugins) return cannot(list.why, list.missing)
  const mine = Object.entries(list.plugins).filter(([k]) => k.startsWith(`${PLUGIN}@`))
  for (const [k, v] of mine) if (!Array.isArray(v)) return cannot(`${list.file} entry ${k} is not a list`)
  const userEls = new Map()
  for (const [k, v] of mine) {
    const users = v.filter((e) => e && e.scope === "user")
    if (users.length) userEls.set(k, users)
  }
  if (userEls.size === 0) return { state: "absent", why: `${PLUGIN} has no user-scope entry in ${list.file}` }
  const userKeys = [...userEls.keys()]
  const sj = readJsonStrict(settingsFile)
  if (!("value" in sj)) return cannot(sj.why)
  const s = sj.value
  const enabled = s && typeof s === "object" && !Array.isArray(s) ? s.enabledPlugins : undefined
  if (!enabled || typeof enabled !== "object" || Array.isArray(enabled)) return cannot(`${settingsFile} has no "enabledPlugins" object`)
  if (userKeys.some((k) => enabled[k] === true)) {
    const enabledUser = userKeys.filter((k) => enabled[k] === true).flatMap((k) => userEls.get(k).map((e) => ({ key: k, version: e.version, installPath: e.installPath })))
    const installPaths = enabledUser.map((e) => e.installPath)
    const allPaths = mine.flatMap(([, v]) => v.map((e) => e && e.installPath))
    return { state: "present", why: `${PLUGIN} is installed at user scope`, installPaths, enabledUser, allPaths }
  }
  if (userKeys.every((k) => enabled[k] === false)) return { state: "absent", why: `${PLUGIN} is disabled (enabledPlugins ${userKeys.join(", ")} is false in ${settingsFile})` }
  return cannot(`${settingsFile} enabledPlugins holds neither true nor false for ${userKeys.filter((k) => typeof enabled[k] !== "boolean").join(", ")}`)
}

// A root matches an installPath when both resolve (realpath) to the same directory. An element with no installPath, or whose
// path does not exist, does not match. SELF CHECK: the rules are written only by the copy that IS the user-scope install, so
// a project-scope or --plugin-dir copy running beside it writes nothing to the user dir.
function rootMatches(root, installPaths) {
  let me
  try { me = fs.realpathSync(root) } catch { return false }
  return installPaths.some((p) => {
    if (typeof p !== "string" || p === "") return false
    try { return fs.realpathSync(p) === me } catch { return false }
  })
}

// STRAY CACHE COPY: PRESENT, this copy is not the user-scope install, its root lies under <cfg>/plugins/cache/ (the
// marketplace cache layout) and it is the installPath of NO element of any scope of any matching key. WHY a defect: Claude
// Code records installPath as the versioned cache dir it runs the plugin from, which is the hook's CLAUDE_PLUGIN_ROOT, compared through
// realpath; so a cache copy that runs although its own list does not name it means the list and the cache disagree, and the USER
// must hear that the rules were not installed. A root outside the cache (a --plugin-dir dev checkout) is a dev session and stays
// quiet, and so does a root that matches a project or local element (a legitimate install at another scope).
// Not stray either (round 4 SF1): a copy older than the user-scope version the list names for an enabled key. WHY: Claude Code
// keeps old version dirs in the cache for a while, and a session started before the update keeps running from one of them; the
// list then rightly names the NEW version dir only, and telling the USER about it would be a false alarm on every update.
// Round 5, two conditions on that exemption. (1) The newer element's installPath must still exist: WHY: when that dir is gone, no
// update is in progress, so the list and the cache really disagree and the USER must hear it. (2) Only elements of the SAME key
// count: the root is <cfg>/plugins/cache/<marketplace>/<plugin>/<version>, which gives the key <PLUGIN>@<marketplace>; WHY: a
// version of another marketplace is a different install and says nothing about this copy being an old session.
// enabledUser are the { key, version, installPath } of the user-scope elements of the enabled matching keys; semver is this copy's plugin.json version.
function isStrayCacheCopy(root, cfg, allPaths, enabledUser, semver) {
  let me
  let cache
  try { me = fs.realpathSync(root); cache = fs.realpathSync(path.join(cfg, "plugins", "cache")) } catch { return false }
  const rel = path.relative(cache, me)
  if (!rel || rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return false
  const myKey = `${PLUGIN}@${rel.split(path.sep)[0]}`
  const newerLive = enabledUser.some((e) => {
    if (e.key !== myKey) return false
    const v = parseSemver(e.version)
    return !!v && cmpSemver(v, semver) > 0 && typeof e.installPath === "string" && e.installPath !== "" && fs.existsSync(e.installPath)
  })
  if (newerLive) return false
  return !rootMatches(root, allPaths)
}

function loadKnownBodies(root) {
  const j = JSON.parse(fs.readFileSync(path.join(root, "rules", "known-janitor-bodies.json"), "utf8"))
  const out = {}
  for (const [k, v] of Object.entries(j)) if (Array.isArray(v)) out[k] = new Set(v)
  return out
}

// Decides and performs the install of one file. Returns { action, file, backup?, why? }.
function installOne(item, ctx) {
  const { src, dest, shared } = item
  const name = path.basename(dest)
  const text = fs.readFileSync(src, "utf8").replace(/^\uFEFF/, "").split("{{3P_DATA_DIR}}").join(ctx.shown)
  if (text.includes("{{")) return { action: "error", file: dest, why: "an unsubstituted {{ token is left in the shipped text" }
  const body = Buffer.from(text, "utf8")
  const want = Buffer.concat([Buffer.from(`<!-- ${PLUGIN}:installed-rule version=${ctx.version} sha256=${sha(body)} -->\n`, "utf8"), body])
  let cur = null
  try { cur = fs.readFileSync(dest) } catch (e) { if (e.code !== "ENOENT") throw e }
  if (cur === null) { atomicWrite(dest, want); return { action: "written", file: dest } }
  if (cur.equals(want)) return { action: "unchanged", file: dest }
  const own = parseOwnMarker(cur)
  if (own) {
    if (shared) {
      // No ping-pong between a dev (--plugin-dir) and a marketplace install: their DATA dirs differ at the same
      // version, so each would rewrite the other substituted path on every session. Rewrite only an older copy,
      // a copy naming OUR DATA dir, or a copy whose named DATA dir is gone (plan section 4).
      const sv = parseSemver(own.version)
      const older = !sv || cmpSemver(sv, ctx.semver) < 0
      const named = namedDataDirs(own.body.toString("utf8")).map((d) => normalize(d, ctx.home))
      const namesOurs = named.length === 0 || named.includes(ctx.dataNorm)
      const gone = named.some((d) => !fs.existsSync(d))
      if (!older && !namesOurs && !gone) return { action: "left", file: dest, why: `version ${own.version} names another existing DATA dir` }
    }
    const untouched = own.hash !== null && sha(own.body) === own.hash
    const backup = untouched ? null : backupFile(dest, cur)
    atomicWrite(dest, want)
    return { action: "written", file: dest, backup }
  }
  // Janitor copy: line 1 is its rule-stamp, or it carries its marker, or (pre-stamp janitor, which copied the
  // source verbatim) the whole file is a known janitor body. BODY rule from plan section 4 point (3).
  const { first, body: afterFirst } = splitFirstLine(cur)
  const stamped = JANITOR_STAMP_RE.test(first.trim())
  const jbody = stamped ? afterFirst : cur
  const known = (ctx.known[name] || new Set()).has(sha(jbody))
  if (stamped || known || cur.includes(JANITOR_MARKER)) {
    // A known body is shipped janitor text, nothing of the user is lost: retaken WITHOUT a backup (point 2).
    const backup = known ? null : backupFile(dest, cur)
    atomicWrite(dest, want)
    return { action: "written", file: dest, backup, why: known ? "retook a known janitor copy" : "took over a janitor copy" }
  }
  return { action: "refused", file: dest, why: "same-named file without a 3-pillars or janitor marker, left untouched", sha: sha(cur) }
}

function listMd(dir) {
  try { return fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort() } catch { return [] }
}

function out(systemMessage, context) {
  const o = {}
  if (systemMessage) o.systemMessage = systemMessage
  o.hookSpecificOutput = { hookEventName: "SessionStart", additionalContext: context }
  return o
}


// The installer lock (round 2 R1). A FILE created with flag wx holding {pid, startedAt, token}: the 0.1.0 mkdir lock
// was broken by age alone (10 min) and released without checking who held it, so a session could remove the lock of
// another. Every fs call here is guarded: an ENOENT or EEXIST from a racing session becomes a note, never a throw.
function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return null // unknown: judged by age alone
  try { process.kill(pid, 0); return true } catch (e) { return e.code !== "ESRCH" } // EPERM: alive, another user
}

// The holder as written, or null when the lock is gone. A lock with no readable JSON (a holder between its wx open and
// its write, or a 0.1.0 lock DIRECTORY) has no pid or token: it is judged by its mtime and compared by its raw bytes.
function readLock(file) {
  let raw = ""
  try { raw = fs.readFileSync(file, "utf8") } catch (e) { if (e.code === "ENOENT") return null }
  let mtime = NaN
  try { mtime = fs.statSync(file).mtimeMs } catch (e) { if (e.code === "ENOENT") return null }
  let j = null
  try { j = JSON.parse(raw) } catch { /* not JSON: see above */ }
  const ok = j && typeof j === "object"
  const started = ok ? Number(j.startedAt) : NaN
  return { raw, token: ok && typeof j.token === "string" ? j.token : null, pid: ok ? j.pid : undefined, startedAt: Number.isFinite(started) ? started : mtime }
}

function removeQuiet(file, notes) {
  try {
    if (fs.statSync(file).isDirectory()) fs.rmdirSync(file)
    else fs.unlinkSync(file)
  } catch (e) { if (e.code !== "ENOENT") notes.push(`could not remove ${file} (${e.code || e.message})`) }
}

// Returns our token when the lock is held, else null (the reason is in notes). Never waits: many sessions start
// together after a /clear, and the holder does the same work.
export function acquireLock(lock, notes, now = Date.now) {
  const token = crypto.randomBytes(16).toString("hex")
  const create = () => {
    try { fs.writeFileSync(lock, JSON.stringify({ pid: process.pid, startedAt: now(), token }), { flag: "wx" }); return true } catch (e) {
      if (e.code !== "EEXIST") notes.push(`could not create ${lock} (${e.code || e.message})`)
      return false
    }
  }
  if (create()) return token
  const h = readLock(lock)
  if (h) {
    const alive = pidAlive(h.pid)
    const age = now() - h.startedAt
    const stale = alive === false || (Number.isFinite(age) && age > LOCK_STALE_MS)
    if (!stale) { notes.push(`another session holds ${lock} (pid ${h.pid ?? "unknown"}); skipped this session`); return null }
    // Break by rename, never by unlink: between our read and the rename a fresh holder may have replaced the stale lock,
    // and the rename moves whatever is there now. Re-read the moved file; only the lock judged stale may be dropped.
    const moved = `${lock}.stale-${uniq()}`
    let renamed = false
    try { fs.renameSync(lock, moved); renamed = true } catch (e) {
      if (e.code !== "ENOENT") { notes.push(`could not break the stale ${lock} (${e.code || e.message}); skipped this session`); return null }
    }
    if (renamed) {
      const again = readLock(moved)
      if (!again || again.token !== h.token || again.raw !== h.raw) {
        try { fs.linkSync(moved, lock) } catch (e) { if (e.code !== "EEXIST") notes.push(`could not put back ${lock} (${e.code || e.message})`) }
        removeQuiet(moved, notes)
        notes.push(`${lock} changed while a stale lock was being broken; skipped this session`)
        return null
      }
      removeQuiet(moved, notes)
      notes.push(`broke a stale ${lock} (pid ${h.pid ?? "unknown"}, ${alive === false ? "not running" : `${Math.round(age / 1000)} s old`})`)
    }
  }
  if (create()) return token // tried once more, never in a loop
  notes.push(`another session took ${lock} first; skipped this session`)
  return null
}

// Removes the lock only while it still holds our token: a lock broken as stale and retaken belongs to someone else.
export function releaseLock(lock, token, notes) {
  const h = readLock(lock)
  if (!h) { notes.push(`${lock} was already gone at release`); return }
  if (h.token !== token) { notes.push(`${lock} holds another session token at release; left in place`); return }
  removeQuiet(lock, notes)
}

// True the first time it is asked at this plugin version, and records the version in <dir>/<name>; error is set when the
// record could not be written (the caller then says so, and the notice repeats next session).
function firstAtVersion(dir, name, version) {
  const file = path.join(dir, name)
  try { if (JSON.parse(fs.readFileSync(file, "utf8")).version === version) return { first: false } } catch { /* never shown */ }
  try {
    fs.mkdirSync(dir, { recursive: true })
    atomicWrite(file, Buffer.from(JSON.stringify({ version }) + "\n"))
  } catch (e) { return { first: true, error: e.message } }
  return { first: true }
}

// Round 2 R3: an ordinary session that inherited AID_AUTH or AMP_AGENT_ID (a shell started from an agent) is skipped
// like a harness agent, so the FIRST skip at each plugin version reaches the USER as a systemMessage naming the
// variable; later skips at that version go to additionalContext only. Tracked in the DATA dir.
function harnessSkip(variable, root, dataRaw, home, tag) {
  const base = `${tag}: skipped, this session looks like an ai-maestro harness agent (${variable} is set), so no 3-pillars rule or reference was installed or updated; a session that only inherited ${variable} gets no rules until it is started without it.`
  let version = "unknown"
  try { version = String(JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin", "plugin.json"), "utf8")).version) } catch { /* shown as unknown */ }
  if (!dataRaw) return out(base, `${base} CLAUDE_PLUGIN_DATA is not set, so this notice cannot be recorded and is shown every session.`)
  const n = firstAtVersion(normalize(dataRaw, home), HARNESS_NOTICE_NAME, version)
  if (!n.first) return out(null, base)
  return out(base, n.error ? `${base} (the notice could not be recorded: ${n.error})` : base)
}

export function install(env = process.env) {
  const tag = `${PLUGIN} rules installer`
  const root = env.CLAUDE_PLUGIN_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
  const home = env.HOME || os.homedir()
  const dataRaw = String(env.CLAUDE_PLUGIN_DATA || "").trim()
  const harness = isHarnessSession(env)
  // A harness session skips the rules (the ai-maestro overlays own them there) but still gets the DATA-dir shims: they do
  // not conflict with the overlays, and on a harness-only host the janitor's frozen path would otherwise never exist.
  // Without a DATA dir or a semver plugin.json there is nowhere safe to write them, so it is the plain skip.
  if (harness && !dataRaw) return harnessSkip(harness, root, dataRaw, home, tag)
  if (!dataRaw) {
    const m = `${tag}: CLAUDE_PLUGIN_DATA is not set, so no rule or reference was installed or updated (a guessed path is never written).`
    return out(m, m)
  }
  let version
  let versionError = null
  try { version = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin", "plugin.json"), "utf8")).version } catch (e) {
    if (!harness) throw e
    versionError = e.message // a harness session still skips, but a broken install must not be hidden: said below
  }
  const semver = parseSemver(version)
  if (!semver) {
    if (harness) {
      const h = harnessSkip(harness, root, dataRaw, home, tag)
      h.hookSpecificOutput.additionalContext += `; no tool shim written: ${versionError ? `plugin.json is unreadable (${versionError})` : `plugin.json version ${version} is not semver`}`
      return h
    }
    const m = `${tag}: plugin.json version ${version} is not semver; nothing installed.`
    return out(m, m)
  }
  // Round 3 I4: created at the expanded path every later use reads. path.resolve("~/d") made <cwd>/~/d, a dir no
  // other use of the DATA dir ever looked at. normalize runs again below, after the mkdir, so a symlinked parent resolves.
  fs.mkdirSync(normalize(dataRaw, home), { recursive: true })
  const dataNorm = normalize(dataRaw, home)
  const lock = path.join(dataNorm, LOCK_NAME)
  const lockNotes = []
  const token = acquireLock(lock, lockNotes)
  if (!token) {
    if (!harness) return out(null, `${tag}: ${lockNotes.join("; ")}`)
    const h = harnessSkip(harness, root, dataRaw, home, tag)
    h.hookSpecificOutput.additionalContext += `; shims: ${lockNotes.join("; ")}`
    return h
  }
  let o
  try {
    o = harness
      ? harnessLocked({ harness, root, home, dataRaw, dataNorm, version, semver, tag })
      : installLocked({ root, home, cfg: configDir(env, home), dataNorm, version, semver, tag })
  } finally {
    releaseLock(lock, token, lockNotes)
  }
  if (lockNotes.length) o.hookSpecificOutput.additionalContext += `; lock: ${lockNotes.join("; ")}`
  return o
}

// The harness skip plus the shim step, under the lock.
function harnessLocked({ harness, root, home, dataRaw, dataNorm, version, semver, tag }) {
  const r = shimReport(runShims(root, dataNorm, version, semver), dataNorm)
  const o = harnessSkip(harness, root, dataRaw, home, tag)
  if (r.ctx) o.hookSpecificOutput.additionalContext += `; ${r.ctx}`
  if (r.errors.length) o.systemMessage = [o.systemMessage, `${tag}: ${r.errors.join("; ")}`].filter(Boolean).join(" ")
  return o
}

function installLocked({ root, home, cfg, dataNorm, version, semver, tag }) {
  // Shims first and outside the janitor gate: the gate concerns only the three contested rules, and the janitor needs its
  // frozen <DATA>/bin path even while the gate defers them. Kept apart from results (and before the rules setup can
  // throw), so a shim error never blocks the rules and a rules failure never blocks the shims.
  const shims = runShims(root, dataNorm, version, semver)
  const ctx = { home, dataNorm, version, semver, shown: shownDataDir(dataNorm, home), known: loadKnownBodies(root) }
  // installed_plugins.json is read ONCE and the parsed object goes to both gates, so they can never disagree about it.
  const list = readInstalledPlugins(cfg)
  const presence = presenceGate(cfg, list)
  // EVERY write into the user rules dir and into the shared <DATA>/rules-reference/ is behind canWrite: PRESENT at user scope AND
  // this copy is the user-scope install. WHY the references too: the DATA dir is shared by every scope of the same
  // plugin@marketplace and the rules are the only thing that points at the references, so a non-self copy at another version
  // would otherwise rewrite the references that the user-scope rules point to. The shims are not behind canWrite (installShims
  // has its own version logic). The harness skip never reaches this function (see install()).
  const canWrite = presence.state === "present" && rootMatches(root, presence.installPaths)
  const gate = canWrite ? janitorGate(list) : { open: false, notEvaluated: true }
  const skipWhy = canWrite ? null : presence.state !== "present" ? presence.why : `this copy is not the user-scope install (${root} is not the installPath of a user-scope entry of ${PLUGIN} that enabledPlugins sets to true)`
  const stray = presence.state === "present" && !canWrite && isStrayCacheCopy(root, cfg, presence.allPaths, presence.enabledUser, semver)
    ? `${PLUGIN} ${version} runs from ${root}, a plugin cache copy that no entry of ${PLUGIN} in ${list.file} names, so the installed list and the cache disagree`
    : null
  const refDir = path.join(dataNorm, "rules-reference")
  const rulesDir = path.join(cfg, "rules")
  if (canWrite) {
    fs.mkdirSync(refDir, { recursive: true })
    fs.mkdirSync(rulesDir, { recursive: true })
  }
  const results = []
  const deferred = []
  const run = (item) => {
    if (NEVER.has(path.basename(item.dest))) return
    try { results.push(installOne(item, ctx)) } catch (e) { results.push({ action: "error", file: item.dest, why: e.message }) }
  }
  // References first, so no rule lands pointing at an absent reference. References carry no version guard of their own; only a
  // self copy writes them, and two self copies (one key listing two user-scope elements at different versions) would write the
  // same DATA references; this is not seen in practice.
  if (canWrite) for (const f of listMd(path.join(root, "rules", "references"))) run({ src: path.join(root, "rules", "references", f), dest: path.join(refDir, f), shared: false })
  const refFailed = results.some((r) => r.action === "error")
  if (!refFailed && canWrite) {
    for (const f of listMd(path.join(root, "rules"))) {
      if (CONTESTED.has(f) && !gate.open) { deferred.push(f); continue }
      run({ src: path.join(root, "rules", f), dest: path.join(rulesDir, f), shared: true })
    }
  }
  const skipped = canWrite ? [] : listMd(path.join(root, "rules")).filter((f) => !NEVER.has(f))
  return report(results, deferred, gate, { ...presence, why: skipWhy ?? presence.why, skipped, stray }, refFailed, dataNorm, version, tag, shims)
}

function report(results, deferred, gate, presence, refFailed, dataNorm, version, tag, shims = []) {
  const by = (a) => results.filter((r) => r.action === a)
  const written = by("written")
  const refused = by("refused")
  const errors = by("error")
  // A refusal is shown to the USER once per (file, bytes); SessionStart fires on every startup, resume, clear and
  // compact, so repeating the same refusal every time is noise. Tracked in the DATA dir.
  const noticesFile = path.join(dataNorm, NOTICES_NAME)
  let seen = []
  try { seen = JSON.parse(fs.readFileSync(noticesFile, "utf8")).refusals || [] } catch { /* first run */ }
  const keys = refused.map((r) => `${r.file}:${r.sha}`)
  const fresh = refused.filter((r, i) => !seen.includes(keys[i]))
  if (keys.join("\n") !== seen.join("\n")) { try { atomicWrite(noticesFile, Buffer.from(JSON.stringify({ refusals: keys }) + "\n")) } catch { /* notices are best effort */ } }
  const lines = []
  if (written.length) lines.push(`installed or updated: ${written.map((r) => path.basename(r.file)).join(", ")}`)
  for (const r of written) if (r.backup && !r.backup.deduped) lines.push(`backed up ${r.file} to ${r.backup.path} before overwriting it (your edit there no longer applies)`)
  for (const r of written) if (r.backup && r.backup.deduped) lines.push(`${r.file} overwritten; its previous bytes were already saved in ${r.backup.path}`)
  const msgRefused = fresh.map((r) => `refused ${r.file}: ${r.why}`)
  const msgErrors = errors.map((r) => `error on ${r.file}: ${r.why}`)
  if (refFailed) msgErrors.push("a reference failed to install, so no rule was installed or updated this session")
  // Shim errors reach the USER (the frozen path is broken); written/unchanged/removed/left go to the session only, so a
  // SessionStart that changes nothing, or a left file that recurs every session, adds no USER message.
  msgErrors.push(...shimReport(shims, dataNorm).errors)
  const sys = [...lines, ...msgRefused, ...msgErrors]
  // Round 3 I2: a gate closed because the janitor state cannot be told is a defect (a broken install list, an odd
  // version), so the USER hears once per plugin version that the three rules are missing. A plain old janitor is the
  // expected state during the migration and stays in additionalContext only.
  // Round 4 I6: the record is dropped on every run where the gate could decide (open, or closed only by an old janitor).
  // Without it a list that breaks, is repaired and breaks again at the SAME plugin version would find the version
  // already recorded and stay silent, leaving the USER without three rules and without a notice.
  // gate.notEvaluated: this copy did not attempt the contested rules (presence not PRESENT, or not the user-scope install),
  // so it neither shows nor drops the record; otherwise a project-scope copy would erase what the user-scope copy recorded.
  if (gate.notEvaluated) {
    // leave the record as it is
  } else if (!gate.cannotTell) {
    try { fs.unlinkSync(path.join(dataNorm, GATE_NOTICE_NAME)) } catch (e) { if (e.code !== "ENOENT") sys.push(`could not clear ${path.join(dataNorm, GATE_NOTICE_NAME)} (${e.code || e.message}); the next undecidable gate may go unannounced`) }
  } else if (deferred.length) {
    const n = firstAtVersion(dataNorm, GATE_NOTICE_NAME, version)
    const note = `not installed: ${deferred.join(", ")} (${gate.why})`
    if (n.first) sys.push(n.error ? `${note} (this notice could not be recorded: ${n.error})` : note)
  }
  // The presence test (see presenceGate): when it cannot be told, the rules are missing because of a defect, so the USER
  // hears once per plugin version; the record is dropped whenever it could be told, so a list that breaks, is repaired
  // and breaks again at the same version is announced again (as the janitor-gate record above). A MISSING list is the
  // normal state of a fresh host, CI or a --plugin-dir session: it goes to additionalContext only, records nothing and
  // clears the record. firstAtVersion records as it asks, so it is called only when a notice will actually be shown
  // (skipped is not empty); with nothing to show, the record is neither written nor dropped.
  if (presence.state === "cannotTell" && !presence.quiet) {
    if (presence.skipped.length) {
      const n = firstAtVersion(dataNorm, PRESENCE_NOTICE_NAME, version)
      const note = `not installed: ${presence.skipped.join(", ")} (${presence.why})`
      if (n.first) sys.push(n.error ? `${note} (this notice could not be recorded: ${n.error})` : note)
    }
  } else {
    try { fs.unlinkSync(path.join(dataNorm, PRESENCE_NOTICE_NAME)) } catch (e) { if (e.code !== "ENOENT") sys.push(`could not clear ${path.join(dataNorm, PRESENCE_NOTICE_NAME)} (${e.code || e.message}); the next undecidable presence test may go unannounced`) }
  }
  // A stray cache copy (see isStrayCacheCopy) is a defect too: Claude Code ran a cache copy that its own list does not name.
  // Its own record, once per plugin version. Round 4: like the records above, it must not outlive the state it announced.
  // Dropped on every run where the copy is self, or is PRESENT and not stray, or the presence is ABSENT (decided, so no stray state
  // holds); without that, a list that is fixed (a self run) and then breaks again at the SAME plugin version would stay silent.
  if (presence.stray && presence.skipped.length) {
    const n = firstAtVersion(dataNorm, STRAY_NOTICE_NAME, version)
    const note = `not installed: ${presence.skipped.join(", ")} (${presence.stray})`
    if (n.first) sys.push(n.error ? `${note} (this notice could not be recorded: ${n.error})` : note)
  } else if ((presence.state === "present" && !presence.stray) || presence.state === "absent") {
    try { fs.unlinkSync(path.join(dataNorm, STRAY_NOTICE_NAME)) } catch (e) { if (e.code !== "ENOENT") sys.push(`could not clear ${path.join(dataNorm, STRAY_NOTICE_NAME)} (${e.code || e.message}); the next stray cache copy may go unannounced`) }
  }
  const ctxLines = [...lines, ...refused.map((r) => `refused ${r.file}: ${r.why}`), ...msgErrors]
  if (presence.skipped.length) ctxLines.push(`not installed: ${presence.skipped.join(", ")} (${presence.why})`)
  for (const r of by("left")) ctxLines.push(`left ${r.file}: ${r.why}`)
  if (deferred.length) ctxLines.push(`not installed: ${deferred.join(", ")} (${gate.why}${gate.janitorOld ? "; the janitor installs its own copies until it is >= 3.9.0" : ""})`)
  ctxLines.push(`${by("unchanged").length} file(s) already current`)
  const shimLine = shimReport(shims, dataNorm).ctx
  if (shimLine) ctxLines.push(shimLine)
  return out(sys.length ? `${tag}: ${sys.join("; ")}` : null, `${tag}: ${ctxLines.join("; ")}`)
}

function main() {
  let o
  try { o = install(process.env) } catch (e) {
    const m = `${PLUGIN} rules installer failed: ${e && e.message ? e.message : String(e)}; the rules were not installed or updated this session.`
    o = out(m, m)
  }
  process.stdout.write(JSON.stringify(o) + "\n")
  process.exitCode = 0
}

const self = fileURLToPath(import.meta.url)
let invoked = ""
try { invoked = process.argv[1] ? fs.realpathSync(process.argv[1]) : "" } catch { /* not a file */ }
if (invoked && invoked === fs.realpathSync(self)) main()
