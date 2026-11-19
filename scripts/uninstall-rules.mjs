// Removes the rules and references this plugin installed (TRDD-GPKCJ7PG; migration plan section 4, Uninstall).
// Run it BEFORE /plugin uninstall: that deletes the DATA dir, and no hook of this plugin runs after it.
// Only files whose FIRST line is this plugin marker are removed. A file whose body no longer matches its marker hash,
// or that carries no hash, counts as edited: it is backed up to <name>.bak-<ts> first and removed only after the
// backup reads back byte-identical, so an edit is never deleted. The D7 user files are never touched.
// Usage: node uninstall-rules.mjs [--data-dir <dir>]...   Exit 0 when every marked file was handled, 1 otherwise.
import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import { PLUGIN, parseOwnMarker, sha, backupFile, normalize, namedDataDirs, configDir, parseShim } from "./install-rules.mjs"

// D7 (OPEN, TRDD-53GAE0MO): the installer no longer writes these files (retake logic removed in 29a7301).
// These names must never be added to rules/ — if they are, the installer writes them but the uninstaller refuses to remove them.
// The uninstaller skips them so a legacy install holding a janitor-stamped copy from before the refactor does not lose it.
// Whether this guard stays permanently is undecided.
const NEVER = new Set(["governance-trdd-kanban.md", "trdd-read-whole-card.md", "governance-trdd-kanban-full.md"])

function markedFiles(dir, errs) {
  // TRDD-3I061UTB: a listing or read error other than ENOENT goes into errs (printed, counted toward exit 1), the way
  // plugins/data and bin/ report theirs. A silent skip let an unreadable rules/ or rules-reference/ folder, or an
  // unreadable marked file, stay behind while the run exited 0 and could say nothing was removed. ENOENT (no folder,
  // or a file gone or a dangling link) is not an error: there is nothing there to remove.
  let names = []
  try { names = fs.readdirSync(dir).filter((f) => f.endsWith(".md") && !NEVER.has(f)).sort() } catch (e) {
    if (e.code !== "ENOENT") errs.push(`could not list ${dir} (${e.code || e.message}); marked files there were not looked for`)
    return []
  }
  const out = []
  for (const f of names) {
    const p = path.join(dir, f)
    let buf
    try { if (!fs.statSync(p).isFile()) continue; buf = fs.readFileSync(p) } catch (e) {
      if (e.code !== "ENOENT") errs.push(`could not read ${p} (${e.code || e.message}); it was not checked for the marker`)
      continue
    }
    const own = parseOwnMarker(buf)
    if (own) out.push({ file: p, buf, own })
  }
  return out
}

export function uninstall(env = process.env, argv = []) {
  const home = env.HOME || os.homedir()
  const lines = []
  let failed = 0
  // Round 3 I1: the same config dir the installer wrote to (CLAUDE_CONFIG_DIR, else ~/.claude).
  const errs = []
  const rules = markedFiles(path.join(configDir(env, home), "rules"), errs)
  // The DATA dirs: given, from the env, and named by the installed rules (a slash command may not see
  // CLAUDE_PLUGIN_DATA, and a dev and a marketplace install each have their own).
  const dataDirs = new Set()
  for (let i = 0; i < argv.length; i++) if (argv[i] === "--data-dir" && argv[i + 1]) dataDirs.add(normalize(argv[++i], home))
  if (String(env.CLAUDE_PLUGIN_DATA || "").trim()) dataDirs.add(normalize(env.CLAUDE_PLUGIN_DATA.trim(), home))
  for (const r of rules) for (const d of namedDataDirs(r.own.body.toString("utf8"))) dataDirs.add(normalize(d, home))
  // Round 4 I7: the marketplace DATA dir is <config dir>/plugins/data/<plugin>-<marketplace>. When the rules are already
  // gone or edited back to unmarked files nothing names it, and a slash command may not see CLAUDE_PLUGIN_DATA, so its
  // references would stay behind; look in the place Claude Code puts every install of this plugin.
  const dataRoot = path.join(configDir(env, home), "plugins", "data")
  let found = []
  try { found = fs.readdirSync(dataRoot, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name.startsWith(`${PLUGIN}-`)) } catch (e) {
    if (e.code !== "ENOENT") { failed++; lines.push(`could not list ${dataRoot} (${e.code || e.message}); references there were not looked for`) }
  }
  for (const e of found) dataDirs.add(normalize(path.join(dataRoot, e.name), home))
  const refs = [...dataDirs].flatMap((d) => markedFiles(path.join(d, "rules-reference"), errs))
  failed += errs.length
  lines.push(...errs)
  // Rules before references, so no rule is left pointing at an absent reference.
  for (const { file, buf, own } of [...rules, ...refs]) {
    const edited = own.hash === null || sha(own.body) !== own.hash
    try {
      if (edited) {
        const b = backupFile(file, buf)
        if (!fs.readFileSync(b.path).equals(buf)) throw new Error(`backup ${b.path} does not read back identical`)
        fs.unlinkSync(file)
        lines.push(`removed ${file} (edited; saved first to ${b.path})`)
      } else {
        fs.unlinkSync(file)
        lines.push(`removed ${file}`)
      }
    } catch (e) {
      failed++
      lines.push(`KEPT ${file}: ${e.message}`)
    }
  }
  // The <DATA>/bin tool shims (the frozen path the janitor calls): generated text, never edited by hand, so removed
  // without a backup. Only a regular file carrying the shim marker goes; anything else in <DATA>/bin is never touched.
  let shims = 0
  for (const d of dataDirs) {
    const bin = path.join(d, "bin")
    let names = []
    try { names = fs.readdirSync(bin).sort() } catch (e) {
      if (e.code !== "ENOENT") { failed++; lines.push(`could not list ${bin} (${e.code || e.message}); shims there were not looked for`) }
    }
    for (const n of names) {
      const p = path.join(bin, n)
      try {
        if (!fs.lstatSync(p).isFile() || !parseShim(fs.readFileSync(p))) continue
        fs.unlinkSync(p)
        shims++
        lines.push(`removed ${p}`)
      } catch (e) { failed++; lines.push(`KEPT ${p}: ${e.message}`) }
    }
  }
  if (!rules.length && !refs.length && !shims) lines.push("no file carrying the 3-pillars-tasks-management marker was found; nothing removed")
  lines.push("governance-trdd-kanban.md, trdd-read-whole-card.md and governance-trdd-kanban-full.md are never touched (decision D7 is open)")
  return { lines, failed }
}

const { lines, failed } = uninstall(process.env, process.argv.slice(2))
process.stdout.write(lines.join("\n") + "\n")
process.exitCode = failed ? 1 : 0
