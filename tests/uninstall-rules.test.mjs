// TRDD-GPKCJ7PG: scripts/uninstall-rules.mjs (the /3p-uninstall-rules command), against migration plan section 4,
// Uninstall. WHY: it is the one place this plugin deletes files in ~/.claude/rules, so it must remove only its own
// marked copies, never lose a USER edit (backup read back byte-identical first) and never touch the D7 files.
// Temp HOME and DATA dirs only; every child process has a timeout. THREEP_INSTALLER / THREEP_UNINSTALLER may point at
// other copies (used to see each assertion fail on a neutered copy).
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import crypto from "node:crypto"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const INSTALLER = process.env.THREEP_INSTALLER || path.join(REPO, "scripts", "install-rules.mjs")
const UNINSTALLER = process.env.THREEP_UNINSTALLER || path.join(REPO, "scripts", "uninstall-rules.mjs")
const RULES = ["prrd-design-rules.md", "trdd-design-tasks.md", "universal-kanban.md"]
const REFS = ["prrd-design-rules-full.md", "trdd-design-tasks-full.md", "universal-kanban-3p300-columns.md"]
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex")
const tmp = (l) => fs.mkdtempSync(path.join(os.tmpdir(), `3p-uninst-${l}-`))
const rulesDir = (home) => path.join(home, ".claude", "rules")
const baks = (dir) => fs.readdirSync(dir).filter((f) => f.includes(".bak"))

function installed() {
  const home = tmp("home")
  const data = path.join(home, ".claude", "plugins", "data", "3p")
  const r = spawnSync(process.execPath, [INSTALLER], { env: { PATH: process.env.PATH, HOME: home, CLAUDE_PLUGIN_ROOT: REPO, CLAUDE_PLUGIN_DATA: data }, encoding: "utf8", timeout: 20000 })
  assert.equal(r.status, 0, r.stderr)
  for (const f of RULES) assert.ok(fs.existsSync(path.join(rulesDir(home), f)), "setup: install failed")
  return { home, data }
}

function uninstall(home, { data, args = [] } = {}) {
  const env = { PATH: process.env.PATH, HOME: home }
  if (data) env.CLAUDE_PLUGIN_DATA = data
  return spawnSync(process.execPath, [UNINSTALLER, ...args], { env, encoding: "utf8", timeout: 20000 })
}

test("unedited copies are removed without a backup, references found through the rule pointers alone", () => {
  const { home, data } = installed()
  const r = uninstall(home) // no CLAUDE_PLUGIN_DATA: the DATA dir comes from the rules
  assert.equal(r.status, 0, r.stdout)
  for (const f of RULES) assert.ok(!fs.existsSync(path.join(rulesDir(home), f)), `${f} not removed`)
  for (const f of REFS) assert.ok(!fs.existsSync(path.join(data, "rules-reference", f)), `${f} not removed`)
  assert.deepEqual(baks(rulesDir(home)), [], "an unedited copy was backed up")
  assert.match(r.stdout, /removed .*universal-kanban\.md/)
})

test("references are found through CLAUDE_PLUGIN_DATA or --data-dir when no rule names them", () => {
  for (const mode of ["env", "arg"]) {
    const { home, data } = installed()
    for (const f of RULES) fs.writeFileSync(path.join(rulesDir(home), f), "# user\n") // rules gone: nothing names DATA
    const r = mode === "env" ? uninstall(home, { data }) : uninstall(home, { args: ["--data-dir", data] })
    assert.equal(r.status, 0)
    for (const f of REFS) assert.ok(!fs.existsSync(path.join(data, "rules-reference", f)), `${mode}: ${f} not removed`)
    for (const f of RULES) assert.equal(fs.readFileSync(path.join(rulesDir(home), f), "utf8"), "# user\n", "an unmarked file was touched")
  }
})

test("an edited copy is backed up byte-identical before removal, and the output names the backup", () => {
  const { home } = installed()
  const f = path.join(rulesDir(home), "trdd-design-tasks.md")
  const edited = Buffer.from(fs.readFileSync(f, "utf8") + "\nmy edit\r\n")
  fs.writeFileSync(f, edited)
  const r = uninstall(home)
  assert.equal(r.status, 0)
  assert.ok(!fs.existsSync(f))
  const b = baks(rulesDir(home))
  assert.equal(b.length, 1)
  assert.match(b[0], /^trdd-design-tasks\.md\.bak-\d{8}_\d{6}[+-]\d{4}$/)
  assert.ok(fs.readFileSync(path.join(rulesDir(home), b[0])).equals(edited), "backup is not byte-identical")
  assert.ok(r.stdout.includes(b[0]))
})

test("a marker without a hash counts as edited and is backed up", () => {
  const home = tmp("home")
  fs.mkdirSync(rulesDir(home), { recursive: true })
  const f = path.join(rulesDir(home), "universal-kanban.md")
  const bytes = Buffer.from("<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 -->\n# x\n")
  fs.writeFileSync(f, bytes)
  assert.equal(uninstall(home).status, 0)
  assert.ok(!fs.existsSync(f))
  const b = baks(rulesDir(home))
  assert.equal(b.length, 1)
  assert.ok(fs.readFileSync(path.join(rulesDir(home), b[0])).equals(bytes))
})

test("files without this plugin marker, janitor copies and the D7 files are never touched", () => {
  const home = tmp("home")
  fs.mkdirSync(rulesDir(home), { recursive: true })
  const keep = {
    "trdd-design-tasks.md": "<!-- ai-maestro-janitor:rule-stamp version=3.8.13 -->\n# janitor\n",
    "my-rule.md": "# mine\n<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 -->\n",
    "governance-trdd-kanban.md": "<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 sha256=" + sha(Buffer.from("# g\n")) + " -->\n# g\n",
    "trdd-read-whole-card.md": "# card\n",
  }
  for (const [n, t] of Object.entries(keep)) fs.writeFileSync(path.join(rulesDir(home), n), t)
  const r = uninstall(home)
  assert.equal(r.status, 0)
  for (const [n, t] of Object.entries(keep)) assert.equal(fs.readFileSync(path.join(rulesDir(home), n), "utf8"), t, `${n} touched`)
  assert.match(r.stdout, /nothing removed/)
})

test("a failed backup leaves the edited file in place and exits 1", (t) => {
  if (process.getuid && process.getuid() === 0) return t.skip("root ignores directory permissions")
  const { home } = installed()
  const f = path.join(rulesDir(home), "prrd-design-rules.md")
  const edited = Buffer.from(fs.readFileSync(f, "utf8") + "\nedit\n")
  fs.writeFileSync(f, edited)
  fs.chmodSync(rulesDir(home), 0o555)
  let r
  try { r = uninstall(home) } finally { fs.chmodSync(rulesDir(home), 0o755) }
  assert.equal(r.status, 1)
  assert.ok(fs.readFileSync(f).equals(edited), "the edited file was lost")
  assert.match(r.stdout, /KEPT .*prrd-design-rules\.md/)
})

test("a backup that cannot be created keeps the edited file even though it could be removed", () => {
  // A 240-byte name is valid, but <name>.bak-<ts> exceeds the 255-byte name limit: only the backup fails.
  const home = tmp("home")
  fs.mkdirSync(rulesDir(home), { recursive: true })
  const f = path.join(rulesDir(home), "x".repeat(237) + ".md")
  const bytes = Buffer.from("<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 sha256=" + "0".repeat(64) + " -->\n# edited\n")
  fs.writeFileSync(f, bytes)
  const r = uninstall(home)
  assert.equal(r.status, 1)
  assert.ok(fs.existsSync(f) && fs.readFileSync(f).equals(bytes), "an edit was deleted after a failed backup")
  assert.match(r.stdout, /KEPT /)
})
