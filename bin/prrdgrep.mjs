// Node entry of the 3-pillars tools (TRDD-P0F9IGRW Plan v2 item 12). It does the job of the bash launcher beside it
// (bin/<tool>) on a host with no bash, such as Windows without Git Bash: run it as `node <plugin root>/bin/<tool>.mjs <args>`.
// One file serves trddgrep, prrdgrep and specgrep: the tool is this file's own name, and the three copies are byte-identical
// (tests/launcher-entry.test.mjs).
//
// WHY the mode is 0644, not executable: the plugin-setup mod (hooks/plugin-setup/rules-io.ts) writes a bash shim in <DATA>/bin for every
// executable file in bin/, and Claude Code puts bin/ on PATH. Executable, this file would get a second shim and a second bare
// command (trddgrep.mjs) on macOS and Linux, where the bash launcher already serves, and a bash shim cannot run where bash is
// missing. WHY .mjs and never .js: the default Windows PATHEXT lists .JS and runs such a file with Windows Script Host.
//
// WHY it always starts a second Node: the bundle loads better-sqlite3 through createRequire, and a NODE_PATH set at run time
// did not reach it (measured 2026-11-28 on Node 20.20.2, 22.23.5 and 26.13.1: set at run time, the package stayed
// MODULE_NOT_FOUND; set before the start, it was found). The bash launcher pays two starts as well: its picker probe and the exec.
//
// WHY it must parse on a Node outside 22-26: such a Node has to reach the pick, or the "needs Node 22-26" line, not a
// syntax error. Checked on Node 20.20.2 (2026-11-28); no oldest Node that parses it is claimed.
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

export const PLUGIN = "3-pillars-tasks-management"
// The better-sqlite3 prebuild range: NATIVE_MIN and NATIVE_MAX of scripts/find-node.sh and engines.node of package.json (a test
// checks that the three agree).
export const NATIVE_MIN = 22
export const NATIVE_MAX = 26
// The probe of scripts/find-node.sh (_pn_probe) without its module load: "<major> <ABI>" from one start of the candidate.
export const PROBE = 'const v = process.versions; v.node.split(".")[0] + " " + v.modules'
const PROBE_TIMEOUT_MS = 15000
// The fixed candidates of scripts/find-node.sh and scripts/build_tools.py (POSIX_NODE_CANDIDATES), a test checks the three
// lists are equal. Absolute on purpose: they are where Homebrew and the Node installer put a system Node.
export const POSIX_CANDIDATES = ["/opt/homebrew/opt/node@22/bin/node", "/opt/homebrew/bin/node", "/usr/local/bin/node"]

const stripSlash = (p) => (p.endsWith("/") ? p.slice(0, -1) : p)
const slashed = (p) => p.split(path.sep).join("/")

// The data dir Claude Code gives the installed copy at root, <config>/plugins/cache/<marketplace>/<plugin>/<version>: it is
// <config>/plugins/data/<id>, id being "<plugin>@<marketplace>" with every byte outside [A-Za-z0-9_-] replaced by "-". Null for
// any other layout. The rule is the one written in bin/trddgrep; scripts/build_tools.py installed_data_dir applies it too, and
// tests/launcher-entry.test.mjs checks that the three agree. The LAST /plugins/cache/ segment counts, because a
// CLAUDE_CONFIG_DIR may itself sit under a path that holds /plugins/cache/.
export function installedDataDir(root) {
  const text = slashed(root)
  const segment = "/plugins/cache/"
  const at = text.lastIndexOf(segment)
  if (at < 0) return null
  const parts = text.slice(at + segment.length).split("/")
  if (parts.length !== 3 || parts.some((p) => p === "")) return null
  let id = ""
  // Per UTF-8 byte, as the launcher's tr does: "café" gives "caf--".
  for (const b of Buffer.from(`${parts[1]}@${parts[0]}`, "utf8")) {
    const c = String.fromCharCode(b)
    id += /[A-Za-z0-9_-]/.test(c) ? c : "-"
  }
  return `${text.slice(0, at)}/plugins/data/${id}`
}

// The data dir and whether the CLI may see the inherited CLAUDE_PLUGIN_DATA, by the rule of bin/trddgrep (its comment says
// why): an installed copy always uses the derived dir and shows the inherited value only when it is that dir; a dev checkout
// takes THREEP_DATA_DIR, else the inherited CLAUDE_PLUGIN_DATA, the first whose name starts with "<plugin>-", else no data dir ("").
// Nothing is printed about an ignored value: the janitor reads the stderr of these tools.
export function dataDirOf(root, env) {
  const inherited = env.CLAUDE_PLUGIN_DATA || ""
  const derived = installedDataDir(root)
  if (derived !== null) return { data: derived, showInherited: inherited !== "" && stripSlash(slashed(inherited)) === derived }
  const named = (p) => p !== "" && path.basename(stripSlash(p)).startsWith(`${PLUGIN}-`)
  let data = ""
  for (const cand of [env.THREEP_DATA_DIR || "", inherited]) {
    if (named(cand)) {
      data = cand
      break
    }
  }
  // WHY no <root>/.deps fallback (TRDD-XA9KN265): a dev checkout runs npm install at the root and the bundle resolves
  // better-sqlite3 from <root>/node_modules; nothing fills <root>/.deps with the package since scripts/ensure-deps.sh was retired.
  // An empty data is "none": the caller adds no NODE_PATH entry and reads no stamp.
  return { data, showInherited: named(inherited) }
}

export const nativeBinary = (data) => path.join(data, "node_modules", "better-sqlite3", "build", "Release", "better_sqlite3.node")

const isFile = (p) => {
  try {
    return fs.statSync(p).isFile()
  } catch {
    return false
  }
}

// The ABI check of bin/trddgrep: trddgrep only (prrdgrep and specgrep never load better-sqlite3 and refuse --no-index), a
// native module present in DATA (an empty data dir has none), and not a lone --version (its one-line answer is a frozen contract).
export function checksAbi(tool, data, args) {
  return tool === "trddgrep" && data !== "" && !(args.length === 1 && args[0] === "--version") && isFile(nativeBinary(data))
}

// The .node-abi stamp the plugin-setup mod writes, trailing newlines removed as a shell command substitution does; ""
// when absent.
export function readStamp(data) {
  if (data === "") return ""
  try {
    return fs.readFileSync(path.join(data, ".node-abi"), "utf8").replace(/\n+$/, "")
  } catch {
    return ""
  }
}

export const inRange = (major) => major >= NATIVE_MIN && major <= NATIVE_MAX

const runnable = (p, platform) => {
  if (!p || !isFile(p)) return false
  if (platform === "win32") return true
  try {
    fs.accessSync(p, fs.constants.X_OK)
    return true
  } catch {
    return false
  }
}

const versionKey = (name) => (name.match(/\d+/g) || ["0"]).map(Number)
const newerFirst = (a, b) => {
  const x = versionKey(a)
  const y = versionKey(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0)
  return 0
}

// Where to look for a Node, in the order of scripts/find-node.sh: the first node on PATH, THREEP_NODE_CANDIDATES (when set,
// even empty, it replaces the fixed list), nvm newest first, then fnm by major from NATIVE_MAX down. A generator: a later
// place is probed only when the earlier ones gave no answer. The Windows forms (node.exe, Program Files, NVM_HOME, the ;
// separator) follow scripts/build_tools.py node_candidates; they are written but not run on Windows yet.
export function* nodeCandidates(env, platform = process.platform) {
  const win = platform === "win32"
  const sep = win ? ";" : ":"
  const exe = win ? "node.exe" : "node"
  for (const dir of String(env.PATH || "").split(sep)) {
    const cand = dir ? path.join(dir, exe) : ""
    if (runnable(cand, platform)) {
      yield cand
      break
    }
  }
  if (env.THREEP_NODE_CANDIDATES !== undefined) yield* env.THREEP_NODE_CANDIDATES.split(sep).filter((c) => c !== "")
  else if (win) yield path.join(env.ProgramFiles || "C:\\Program Files", "nodejs", "node.exe")
  else yield* POSIX_CANDIDATES
  const nvm = win ? env.NVM_HOME || "" : path.join(env.NVM_DIR || path.join(env.HOME || os.homedir(), ".nvm"), "versions", "node")
  const listVersions = () => {
    try {
      return fs.readdirSync(nvm).filter((d) => d.startsWith("v")).sort(newerFirst)
    } catch {
      return []
    }
  }
  for (const v of nvm ? listVersions() : []) yield win ? path.join(nvm, v, "node.exe") : path.join(nvm, v, "bin", "node")
  let fnm = ""
  for (const dir of String(env.PATH || "").split(sep)) {
    const cand = dir ? path.join(dir, win ? "fnm.exe" : "fnm") : ""
    if (runnable(cand, platform)) {
      fnm = cand
      break
    }
  }
  if (fnm === "") return
  for (let major = NATIVE_MAX; major >= NATIVE_MIN; major--) {
    // ubs:ignore runs the user's own fnm (argv list, no shell) to ask where its Node of this major is, as find-node.sh does.
    const r = spawnSync(fnm, ["exec", `--using=${major}`, "node", "-p", "process.execPath"], { encoding: "utf8", timeout: PROBE_TIMEOUT_MS, env })
    if (!r.error && r.status === 0 && String(r.stdout).trim() !== "") yield String(r.stdout).trim()
  }
}

// { path, major, abi } of a Node candidate, or null when it is not a runnable file or gives no answer.
export function probe(node, platform = process.platform) {
  if (!runnable(node, platform)) return null
  // ubs:ignore probes a Node candidate (argv list, no shell); candidates come from PATH, THREEP_NODE_CANDIDATES and the fixed dirs.
  const r = spawnSync(node, ["-p", PROBE], { encoding: "utf8", timeout: PROBE_TIMEOUT_MS })
  if (r.error || r.status !== 0) return null
  const m = /^(\d+) (\S+)/.exec(String(r.stdout).trim())
  return m ? { path: node, major: Number(m[1]), abi: m[2] } : null
}

// The pick of scripts/find-node.sh pick_node_native with THREEP_NODE_ABI=want: the first in-range Node whose ABI is want, else
// the first in-range Node, else null. Not ported: its dev-checkout preference (no stamp, a binary in <root>/node_modules).
export function pickNode(env, want, platform = process.platform) {
  let first = null
  for (const cand of nodeCandidates(env, platform)) {
    const p = probe(cand, platform)
    if (p === null || !inRange(p.major)) continue
    if (first === null) first = p
    if (!want || p.abi === want) return p
  }
  return first
}

// Which Node runs the bundle, and whether --no-index is added. current: this process as { path, major, abi }; check: the ABI
// check applies (checksAbi); built: the stamp; pick(want): another Node (pickNode). This Node runs when it is in range and
// the stamp matches it. Another one is looked for only when it could do better: this Node is out of range, or the stamp names
// another ABI. Null when no Node in range exists at all.
export function chooseNode(current, check, built, pick) {
  const ok = inRange(current.major)
  if (ok && (!check || built === current.abi)) return { node: current, noIndex: false }
  if (ok) {
    const other = built === "" ? null : pick(built)
    if (other !== null && other.abi === built) return { node: other, noIndex: false }
    return { node: current, noIndex: true }
  }
  const other = pick(built)
  if (other === null) return null
  return { node: other, noIndex: check && other.abi !== built }
}

function main() {
  const file = fs.realpathSync(fileURLToPath(import.meta.url))
  const tool = path.basename(file, ".mjs")
  const root = path.dirname(path.dirname(file))
  const args = process.argv.slice(2)
  const env = process.env
  const dataDir = dataDirOf(root, env)
  const built = readStamp(dataDir.data)
  const current = { path: process.execPath, major: Number(process.versions.node.split(".")[0]), abi: process.versions.modules }
  const choice = chooseNode(current, checksAbi(tool, dataDir.data, args), built, (want) => pickNode(env, want))
  if (choice === null) {
    process.stderr.write(`${tool}: needs Node ${NATIVE_MIN}-${NATIVE_MAX} (better-sqlite3 native build range); none found. Install one, e.g. 'brew install node@22' or 'nvm install 22'.\n`)
    process.exit(2)
  }
  const argv = args.slice()
  if (choice.noIndex) {
    process.stderr.write(`trddgrep: better-sqlite3 was built for Node ABI ${built || "unknown (no .node-abi stamp)"}, ${choice.node.path} is ABI ${choice.node.abi || "unknown"}; answering from the corpus walk (--no-index) until the next session start reinstalls it\n`)
    if (!argv.includes("--no-index")) argv.push("--no-index")
  }
  const childEnv = Object.assign({}, env)
  if (!dataDir.showInherited) delete childEnv.CLAUDE_PLUGIN_DATA
  // WHY nothing is added for an empty data dir (TRDD-XA9KN265): path.join("", "node_modules") is the relative "node_modules" of the
  // caller's cwd; a dev checkout resolves better-sqlite3 from <root>/node_modules by itself.
  if (dataDir.data !== "") {
    const modules = path.join(dataDir.data, "node_modules")
    childEnv.NODE_PATH = env.NODE_PATH ? `${modules}${path.delimiter}${env.NODE_PATH}` : modules
  }
  // WHY THREEP_DEPS_DIR (TRDD-TC6JUP7D): Claude Code's automatic npm install puts an UNBUILT better-sqlite3 in <cache>/<version>/node_modules and
  // Node resolves parent node_modules BEFORE NODE_PATH, so the bundle resolves better-sqlite3 from THREEP_DEPS_DIR when set.
  // Deleted when the data dir is empty so an inherited value never leaks in. CLAUDE_PLUGIN_DATA is not written (TRDD-VA8SPL2P).
  if (dataDir.data !== "") childEnv.THREEP_DEPS_DIR = dataDir.data
  else delete childEnv.THREEP_DEPS_DIR
  // ubs:ignore runs the Node chosen above on this plugin's own bundle (argv list, no shell), as the bash launcher execs it.
  const r = spawnSync(choice.node.path, [path.join(root, "bin", "lib", `${tool}.mjs`)].concat(argv), { stdio: "inherit", env: childEnv })
  if (r.error) {
    process.stderr.write(`${tool}: cannot start ${choice.node.path}: ${r.error.message}\n`)
    process.exit(2)
  }
  // The exit status and the signal of the bundle reach the caller, as with the launcher's exec.
  if (r.signal) process.kill(process.pid, r.signal)
  process.exit(r.status === null ? 1 : r.status)
}

// main runs only when this file is the script Node was started with: a test that imports it for its functions runs nothing.
const startedAs = () => {
  try {
    return process.argv[1] ? fs.realpathSync(process.argv[1]) : ""
  } catch {
    return ""
  }
}
const started = startedAs()
if (started !== "" && started === fs.realpathSync(fileURLToPath(import.meta.url))) main()
