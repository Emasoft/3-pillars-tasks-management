// Installer of the 3-pillars rules and references (TRDD-GPKCJ7PG; contract: migration plan
// design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md section 4). It ran at each SessionStart, through
// scripts/install-rules.sh, until the plugin-setup mod (hooks/plugin-setup) took that job over in TRDD-P0F9IGRW 5d. It
// stays for scripts/uninstall-rules.mjs, which imports it, for the tests that check the mod's texts against it, and for an
// older copy of the plugin on the same DATA, which still runs it.
// Plain Node ESM with no npm dependency: it ran in parallel with ensure-deps.sh, before anything was installed.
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
const LOCK_NAME = ".rules-install.lock" // not the .install.lock of the deps install: the two hooks ran in parallel
const NOTICES_NAME = ".rules-install-notices.json"
// A lock older than this is stale even when its pid looks alive (a pid can be reused): 6x the 20 s timeout its
// SessionStart hook had in hooks/hooks.json, so a live holder, which that timeout killed at 20 s, never reached it.
const LOCK_STALE_MS = 120 * 1000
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
// nothing else. The 0.1.0 regex was anchored only at the start, so "3.9.0.1" or "3.9.0-beta" read as 3.9.0 and mis-ordered
// an own copy. Returns [major, minor, patch, prerelease identifiers or null]; null when unparsable, which every caller
// treats as older (an own copy with an unreadable version is rewritten). Build metadata is dropped: it never orders.

export function parseSemver(v) {
  const id = "[0-9A-Za-z-]+"
  const m = new RegExp(`^v?(\\d+)\\.(\\d+)\\.(\\d+)(?:-(${id}(?:\\.${id})*))?(?:\\+${id}(?:\\.${id})*)?$`).exec(String(v ?? ""))
  return m ? [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? null : m[4]?.split(".")] : null
}
// Numeric order, never text order (3.10.0 > 3.9.0). A prerelease sorts BELOW its release (3.9.0-beta < 3.9.0, so a beta
// keeps the version older); two prereleases compare identifier by identifier, numeric below alphanumeric (semver 11).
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

// The Claude config dir (round 3 I1). Claude Code keeps settings, rules/ and plugins/ (the installed plugins list and the
// plugin DATA dirs) under CLAUDE_CONFIG_DIR when it is set, else under ~/.claude. Writing ~/.claude/rules under a moved
// config dir would install rules Claude Code never loads, and reading ~/.claude/plugins would read the wrong list.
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
// agent without the tools on PATH needs a FROZEN path: <CLAUDE_PLUGIN_DATA>/bin/<tool>. Each
// shim bakes the resolved plugin root and execs that launcher. A dev (--plugin-dir) and a marketplace install have
// different DATA dirs, so the two never rewrite each other's shims (no ping-pong).
export const SHIM_MARKER = `# ${PLUGIN}:data-bin-shim`
const BAKED_ROOT = "# baked-root="
// Single-quoted for bash: a path with spaces, $, backticks or quotes is taken literally.
const shq = (s) => `'${String(s).split("'").join("'\\''")}'`
// A path is written into a rule as a command prefix (TRDD-N7IYLXR1): shell-safe characters stay as they are, anything else
// (a space, a $, a quote) is single-quoted, and `'/a b/bin'/prrdgrep` still runs as one word.
const shArg = (s) => (/^[A-Za-z0-9_./@%+=:,-]+$/.test(s) ? s : shq(s))

export function shimText(root, name, version, dataDir) {
  const launcher = path.join(root, "bin", name)
  return [
    "#!/usr/bin/env bash",
    `${SHIM_MARKER} version=${version}`,
    `${BAKED_ROOT}${JSON.stringify(root)}`,
    `# Frozen path to the ${name} launcher of ${PLUGIN}, rewritten by scripts/install-rules.mjs at SessionStart; do not edit.`,
    `launcher=${shq(launcher)}`,
    // Our own DATA dir for the launcher, in THREEP_DATA_DIR and not CLAUDE_PLUGIN_DATA (TRDD-VA8SPL2P): the harness sets
    // CLAUDE_PLUGIN_DATA per plugin and a shim must never write it, so an inherited value passes through untouched. The
    // launcher (bin/*) reads THREEP_DATA_DIR in a dev checkout and derives the dir from its own path in an installed copy.
    `export THREEP_DATA_DIR=${shq(dataDir)}`,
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

// installShims with any throw turned into one error entry, so the shims never stop the rules.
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

// Decides and performs the install of one file. Returns { action, file, backup?, why? }.
function installOne(item, ctx) {
  const { src, dest, shared } = item
  // {{3P_BIN_DIR}}: the absolute <DATA>/bin dir the shims are installed in (same dataNorm), never the ~/ form, so a command
  // in a rule is a path the shell runs as written; WHY: a bare tool name resolves through PATH, where another product may sit first.
  const text = fs.readFileSync(src, "utf8").replace(/^\uFEFF/, "").split("{{3P_DATA_DIR}}").join(ctx.shown).split("{{3P_BIN_DIR}}").join(ctx.binDir)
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
  return { action: "refused", file: dest, why: "same-named file without a 3-pillars marker, left untouched", sha: sha(cur) }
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


export function install(env = process.env) {
  const tag = `${PLUGIN} rules installer`
  const root = env.CLAUDE_PLUGIN_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
  const home = env.HOME || os.homedir()
  const dataRaw = String(env.CLAUDE_PLUGIN_DATA || "").trim()
  if (!dataRaw) {
    const m = `${tag}: CLAUDE_PLUGIN_DATA is not set, so no rule or reference was installed or updated (a guessed path is never written).`
    return out(m, m)
  }
  let version
  version = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin", "plugin.json"), "utf8")).version
  const semver = parseSemver(version)
  if (!semver) {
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
  if (!token) return out(null, `${tag}: ${lockNotes.join("; ")}`)
  let o
  try {
    o = installLocked({ root, home, cfg: configDir(env, home), dataNorm, version, semver, tag })
  } finally {
    releaseLock(lock, token, lockNotes)
  }
  if (lockNotes.length) o.hookSpecificOutput.additionalContext += `; lock: ${lockNotes.join("; ")}`
  return o
}

function installLocked({ root, home, cfg, dataNorm, version, semver, tag }) {
  // Shims first, kept apart from results (and before the rules setup can throw), so a shim error never blocks the
  // rules and a rules failure never blocks the shims.
  const shims = runShims(root, dataNorm, version, semver)
  const ctx = { home, dataNorm, version, semver, shown: shownDataDir(dataNorm, home), binDir: shArg(path.join(dataNorm, "bin")) } // binDir: where installShims writes, shell-ready
  const refDir = path.join(dataNorm, "rules-reference")
  const rulesDir = path.join(cfg, "rules")
  fs.mkdirSync(refDir, { recursive: true })
  fs.mkdirSync(rulesDir, { recursive: true })
  const results = []
  const run = (item) => {
    try { results.push(installOne(item, ctx)) } catch (e) { results.push({ action: "error", file: item.dest, why: e.message }) }
  }
  // References first, so no rule lands pointing at an absent reference.
  for (const f of listMd(path.join(root, "rules", "references"))) run({ src: path.join(root, "rules", "references", f), dest: path.join(refDir, f), shared: false })
  const refFailed = results.some((r) => r.action === "error")
  if (!refFailed) {
    for (const f of listMd(path.join(root, "rules"))) {
      run({ src: path.join(root, "rules", f), dest: path.join(rulesDir, f), shared: true })
    }
  }
  return report(results, refFailed, dataNorm, version, tag, shims)
}

function report(results, refFailed, dataNorm, version, tag, shims = []) {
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
  const ctxLines = [...lines, ...refused.map((r) => `refused ${r.file}: ${r.why}`), ...msgErrors]
  for (const r of by("left")) ctxLines.push(`left ${r.file}: ${r.why}`)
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
