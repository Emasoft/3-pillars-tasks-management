// SessionStart installer of the 3-pillars rules and references (TRDD-GPKCJ7PG; contract: migration plan
// design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md section 4).
// Plain Node ESM with no npm dependency: it runs in parallel with ensure-deps.sh, before anything is installed.
// rules/*.md go to ~/.claude/rules/, rules/references/*.md to <CLAUDE_PLUGIN_DATA>/rules-reference/. Every installed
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
const JANITOR_SAFE = [3, 9, 0]
const LOCK_NAME = ".rules-install.lock" // not ensure-deps.sh .install.lock: the two hooks run in parallel
const NOTICES_NAME = ".rules-install-notices.json"
const LOCK_STALE_MS = 10 * 60 * 1000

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

// Numeric semver, never text order (3.10.0 > 3.9.0). null when unparsable.
export function parseSemver(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(String(v || "").trim())
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}
export function cmpSemver(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1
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

// Temp file in the same directory + rename: a reader never sees a half-written rule.
export function atomicWrite(file, buf) {
  const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(4).toString("hex")}`
  fs.writeFileSync(tmp, buf, { flag: "wx" })
  try { fs.renameSync(tmp, file) } catch (e) { try { fs.unlinkSync(tmp) } catch { /* already gone */ } throw e }
}

// The janitor harness signal, the same as ai-maestro-janitor scripts/lib/state.py:1124 in_ai_maestro_agent_env
// (called by scripts/lib/harness_backend.py:414 is_harness_session, used at scripts/hooks/on-session-start.py:957
// to skip its user-scope rule installer): AIMAESTRO_AGENT or THIS_IS_AIMAESTRO truthy, or AMP_AGENT_ID or AID_AUTH set.
export function isHarnessSession(env) {
  for (const n of ["AIMAESTRO_AGENT", "THIS_IS_AIMAESTRO"]) if (["1", "true", "yes", "on"].includes(String(env[n] || "").trim().toLowerCase())) return true
  return ["AMP_AGENT_ID", "AID_AUTH"].some((n) => String(env[n] || "").trim() !== "")
}

// Open when no USER-scope ai-maestro-janitor entry exists or every one is >= 3.9.0. Project-scope entries write
// their own project .claude/rules, not ~/.claude/rules, so they do not count. Unreadable file: closed.
export function janitorGate(home) {
  const file = path.join(home, ".claude", "plugins", "installed_plugins.json")
  let j
  try { j = JSON.parse(fs.readFileSync(file, "utf8")) } catch (e) {
    if (e.code === "ENOENT") return { open: true, why: "ai-maestro-janitor is not installed" }
    return { open: false, why: `${file} is unreadable (${e.message})` }
  }
  const versions = []
  for (const [k, v] of Object.entries((j && j.plugins) || {})) {
    if (!k.startsWith("ai-maestro-janitor@") || !Array.isArray(v)) continue
    for (const e of v) if (e && e.scope === "user") versions.push(String(e.version))
  }
  if (versions.length === 0) return { open: true, why: "ai-maestro-janitor is not installed at user scope" }
  const old = versions.filter((v) => { const s = parseSemver(v); return !s || cmpSemver(s, JANITOR_SAFE) < 0 })
  if (old.length) return { open: false, why: `ai-maestro-janitor ${old.join(", ")} is installed at user scope (< 3.9.0)` }
  return { open: true, why: `ai-maestro-janitor ${versions.join(", ")} (>= 3.9.0)` }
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
  const text = fs.readFileSync(src, "utf8").replace(/^﻿/, "").split("{{3P_DATA_DIR}}").join(ctx.shown)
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

export function install(env = process.env) {
  const tag = `${PLUGIN} rules installer`
  if (isHarnessSession(env)) return out(null, `${tag}: skipped, this is an ai-maestro harness agent session.`)
  const root = env.CLAUDE_PLUGIN_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
  const home = env.HOME || os.homedir()
  const dataRaw = String(env.CLAUDE_PLUGIN_DATA || "").trim()
  if (!dataRaw) {
    const m = `${tag}: CLAUDE_PLUGIN_DATA is not set, so no rule or reference was installed or updated (a guessed path is never written).`
    return out(m, m)
  }
  const version = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin", "plugin.json"), "utf8")).version
  const semver = parseSemver(version)
  if (!semver) { const m = `${tag}: plugin.json version ${version} is not semver; nothing installed.`; return out(m, m) }
  fs.mkdirSync(path.resolve(dataRaw), { recursive: true })
  const dataNorm = normalize(dataRaw, home)
  const lock = path.join(dataNorm, LOCK_NAME)
  // Tried ONCE: many sessions start together after a /clear, and the holder does the same work.
  try { fs.mkdirSync(lock) } catch (e) {
    if (e.code !== "EEXIST") throw e
    let stale = false
    try { stale = Date.now() - fs.statSync(lock).mtimeMs > LOCK_STALE_MS } catch { /* vanished */ }
    if (!stale) return out(null, `${tag}: another session holds ${lock}; skipped this session.`)
    fs.rmdirSync(lock)
    try { fs.mkdirSync(lock) } catch { return out(null, `${tag}: another session holds ${lock}; skipped this session.`) }
  }
  try {
    return installLocked({ root, home, dataNorm, version, semver, tag })
  } finally {
    try { fs.rmdirSync(lock) } catch { /* already released */ }
  }
}

function installLocked({ root, home, dataNorm, version, semver, tag }) {
  const ctx = { home, dataNorm, version, semver, shown: shownDataDir(dataNorm, home), known: loadKnownBodies(root) }
  const gate = janitorGate(home)
  const refDir = path.join(dataNorm, "rules-reference")
  const rulesDir = path.join(home, ".claude", "rules")
  fs.mkdirSync(refDir, { recursive: true })
  fs.mkdirSync(rulesDir, { recursive: true })
  const results = []
  const deferred = []
  const run = (item) => {
    if (NEVER.has(path.basename(item.dest))) return
    try { results.push(installOne(item, ctx)) } catch (e) { results.push({ action: "error", file: item.dest, why: e.message }) }
  }
  // References first, so no rule lands pointing at an absent reference.
  for (const f of listMd(path.join(root, "rules", "references"))) run({ src: path.join(root, "rules", "references", f), dest: path.join(refDir, f), shared: false })
  const refFailed = results.some((r) => r.action === "error")
  if (!refFailed) {
    for (const f of listMd(path.join(root, "rules"))) {
      if (CONTESTED.has(f) && !gate.open) { deferred.push(f); continue }
      run({ src: path.join(root, "rules", f), dest: path.join(rulesDir, f), shared: true })
    }
  }
  return report(results, deferred, gate, refFailed, dataNorm, tag)
}

function report(results, deferred, gate, refFailed, dataNorm, tag) {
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
  const sys = [...lines, ...msgRefused, ...msgErrors]
  const ctxLines = [...lines, ...refused.map((r) => `refused ${r.file}: ${r.why}`), ...msgErrors]
  for (const r of by("left")) ctxLines.push(`left ${r.file}: ${r.why}`)
  if (deferred.length) ctxLines.push(`not installed: ${deferred.join(", ")} (${gate.why}; the janitor installs its own copies until it is >= 3.9.0)`)
  ctxLines.push(`${by("unchanged").length} file(s) already current`)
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
