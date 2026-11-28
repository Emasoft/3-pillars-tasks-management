// The in-process Node oracle of the kanbangrep plan (TRDD-8ZVBIW66, card K94). It prints what trddgrep answers, as JSON lines, so
// the Rust tool can be diffed against it later (K01 step 1, K95-K98). It WRITES NOTHING, to any corpus or anywhere else.
//
//   node scripts/kanbangrep-oracle.mjs cards       --design-dir <d>   one line per card the walk yields, then {"vanished": [...]}
//   node scripts/kanbangrep-oracle.mjs next        --design-dir <d>   the ranking `next` prints, one line per ready card, then {"unparsedOpen": [...]}
//   node scripts/kanbangrep-oracle.mjs blocked     --design-dir <d>   {id, openBlockers} per id, one row per id from its last copy, in the walk order of its first copy
//   node scripts/kanbangrep-oracle.mjs frontmatter <file>...          {data, error, file} per file, through parseFrontmatter of the bundle (trddgrep's own typed parse)
//
// Exit 0 ok, 2 bad arguments (or a design dir / file that is not there), 3 the corpus changed while the oracle ran (X2).
//
// WHY it reads through bin/lib/card-graph.mjs: that bundle is built from the same module (src/lib/pillar/card-graph.ts) the trddgrep
// bundle walks and ranks with, so the oracle answers with the code trddgrep runs, not with a copy of it: the walk, the blocker graph, the ranker,
// the frontmatter parse (mode 4, with its language-fence refusal and engine overrides), the registry path and the PROJECT-sibling rule of a LOCAL corpus are all re-exports.
//
// WALK ORDER (read in src/lib/trdd-store.ts and src/lib/pillar/store.ts): the zones in the order proposals, tasks, archived;
// inside a zone the file names that pass the document test, sorted with the default JS sort (UTF-16 code units). `next` keeps
// that order for ties (Array.prototype.sort is stable). Only the WALK is used, never the SQLite index: the oracle is the
// reference the index-backed answers are compared with.
//
// WHY the snapshot comes before the output (X2 of the plan): a diff that finds the corpus changed means the run measured a moving
// target, so the output is withheld and the difference goes to stderr with exit 3.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { cardGraph, parseFrontmatter, projectDesignDirForLocal, readyQueueFrom, readyQueueInput, registryPath, walkCards } from "../bin/lib/card-graph.mjs"

const MODES = ["cards", "next", "blocked", "frontmatter"]
const USAGE = "usage: kanbangrep-oracle.mjs (cards|next|blocked) --design-dir <dir> | frontmatter <file>..."

class UsageError extends Error {}

// ---- X2: the mtime AND inode snapshot ----

/** One entry as "kind dev ino size mtimeNs" (BigInt stat: nanoseconds, no float rounding), or "absent". lstat, so a symlink is itself and is never followed. */
function entrySignature(p) {
  let st
  try {
    st = fs.lstatSync(p, { bigint: true })
  } catch (err) {
    if (err.code === "ENOENT") return "absent"
    throw err
  }
  const kind = st.isDirectory() ? "dir" : st.isSymbolicLink() ? "link" : "file"
  return `${kind} dev=${st.dev} ino=${st.ino} size=${st.size} mtimeNs=${st.mtimeNs}`
}

/**
 * The signature of every entry of each tree (the root and everything below it) and of each single entry, keyed by absolute path.
 * A tree gives its directories and files; an entry (the registry file, a named file, the parent dir of a named file) is looked at alone.
 */
export function takeSnapshot({ trees = [], entries = [] }) {
  const snap = new Map()
  const addTree = (p) => {
    const sig = entrySignature(p)
    snap.set(p, sig)
    if (sig.startsWith("dir ")) for (const name of fs.readdirSync(p)) addTree(path.join(p, name))
  }
  for (const t of trees) addTree(path.resolve(t))
  for (const e of entries) snap.set(path.resolve(e), entrySignature(path.resolve(e)))
  return snap
}

/** The differences between two snapshots, one line each "path: before -> after", sorted by path; an empty list means nothing changed. */
export function diffSnapshots(before, after) {
  const keys = [...new Set([...before.keys(), ...after.keys()])].sort()
  const out = []
  for (const k of keys) {
    const b = before.get(k) ?? "absent"
    const a = after.get(k) ?? "absent"
    if (a !== b) out.push(`${k}: ${b} -> ${a}`)
  }
  return out
}

// ---- deterministic JSON: keys sorted at every level, no colour, one object per line ----

/** The canonical text of a value. A key named __proto__ is written as any other key. Non-JSON values get a tagged form: Date {"$date"}, a non-finite number {"$num"}, a Buffer {"$bin"} (hex). */
function canon(v) {
  if (v === null || v === undefined) return "null"
  if (typeof v === "string" || typeof v === "boolean") return JSON.stringify(v)
  if (typeof v === "number") return Number.isFinite(v) ? JSON.stringify(v) : canon({ $num: String(v) })
  if (v instanceof Date) return canon({ $date: Number.isNaN(v.getTime()) ? "Invalid Date" : v.toISOString() })
  if (v instanceof Uint8Array) return canon({ $bin: Buffer.from(v).toString("hex") })
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`
  const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`
}

// ---- modes 1-3: through the library bundle ----

/** The walk of a corpus and the blocker graph over it, built the way scripts/trddgrep.mjs builds them (byId: the last card of an id wins). */
function readCorpus(designDir) {
  const vanished = []
  const cards = []
  for (const [card] of walkCards(designDir, vanished)) cards.push(card)
  const graph = cardGraph(designDir, new Map(cards.map((c) => [c.id, c])))
  return { cards, vanished, graph }
}

function cardsMode({ designDir }) {
  const { cards, vanished, graph } = readCorpus(designDir)
  const lines = cards.map((c) => ({
    blockerRefs: c.blockerRefs,
    column: c.column,
    file: path.relative(designDir, c.filePath),
    id: c.id,
    labels: c.labels,
    openBlockers: graph.openBlockers(c),
    ...(c.parseError ? { parseError: c.parseError } : {}),
    priority: c.priority,
    title: c.title,
    zone: c.zone,
  }))
  lines.push({ vanished: vanished.map((f) => path.relative(designDir, f)) })
  return lines
}

function nextMode({ designDir }) {
  const { cards, graph } = readCorpus(designDir)
  // Exactly the call of the next case of scripts/trddgrep.mjs: the cards in the ranker shape, and the PROJECT-sibling lookup for refs beyond this root.
  const queue = readyQueueFrom(readyQueueInput(cards), graph.outside)
  const lines = queue.map((r, i) => ({ column: r.column, id: r.id, priority: r.priority, rank: i + 1, title: r.title, unblocks: r.unblocks }))
  // trddgrep omits every open card whose frontmatter does not parse (its real column is unknown) and exits 3; the oracle names them.
  lines.push({ unparsedOpen: cards.filter((c) => c.parseError && c.zone !== "archived").map((c) => c.id) })
  return lines
}

function blockedMode({ designDir }) {
  const { cards, graph } = readCorpus(designDir)
  // WHY (TRDD-4WBM1GX0, spec design/specs/kanbangrep/cross-corpus.md section 3): every lookup of an id uses its LAST copy in walk order,
  // and blocked shows one row per id. A Map keeps the first insertion position and the last value set, so each id sits where its first
  // copy is and carries the data of its last copy. One row per copy printed a duplicate id twice.
  const byId = new Map(cards.map((c) => [c.id, c]))
  return [...byId.values()].map((c) => ({ id: c.id, openBlockers: graph.openBlockers(c) }))
}

// ---- mode 4: the typed frontmatter parse of trddgrep ----

/** {data, error, file} per file: data from parseFrontmatter of the bundle (src/lib/gray-matter-nocache.ts, the one parse trddgrep reads cards with), or data null and error = the message it throws (a language fence, a non-mapping top level, a YAML error). */
function frontmatterMode({ files }) {
  return files.map((file) => {
    const raw = fs.readFileSync(file, "utf-8")
    try {
      return { data: parseFrontmatter(raw, file).data, error: null, file }
    } catch (err) {
      return { data: null, error: err?.message || String(err), file }
    }
  })
}

// ---- arguments and the run ----

function parseArgs(argv) {
  const [mode, ...rest] = argv
  if (!MODES.includes(mode)) throw new UsageError(USAGE)
  if (mode === "frontmatter") {
    if (rest.length === 0 || rest.some((a) => a.startsWith("--"))) throw new UsageError(USAGE)
    return { mode, files: rest.map((f) => path.resolve(f)) }
  }
  if (rest.length !== 2 || rest[0] !== "--design-dir" || rest[1] === "" || rest[1].startsWith("--")) throw new UsageError(USAGE)
  return { mode, designDir: path.resolve(rest[1]) }
}

/**
 * What the X2 snapshot covers for a parsed run. The registry file trddgrep writes, at the path trddgrep computes (registryPath of the bundle, not a copy of its formula).
 * Modes 1-3: the whole design dir, and, when it is a LOCAL corpus, the PROJECT sibling design dir that cardGraph outside() reads beyond the root (projectDesignDirForLocal of
 * the bundle) if that dir exists, so a change there is seen too. Mode 4: every named file and its parent dir.
 */
export function snapshotScope(args) {
  const registry = registryPath()
  if (args.mode === "frontmatter") return { trees: [], entries: [registry, ...args.files, ...new Set(args.files.map((f) => path.dirname(f)))] }
  const sibling = projectDesignDirForLocal(args.designDir)
  return { trees: [args.designDir, ...(sibling !== null && fs.existsSync(sibling) ? [sibling] : [])], entries: [registry] }
}

const MODE_FUNCTIONS = { cards: cardsMode, next: nextMode, blocked: blockedMode, frontmatter: frontmatterMode }

function run(argv) {
  const args = parseArgs(argv)
  if (args.mode === "frontmatter") {
    for (const f of args.files) if (!fs.existsSync(f) || !fs.statSync(f).isFile()) throw new UsageError(`not a readable file: ${f}`)
  } else if (!fs.existsSync(args.designDir) || !fs.statSync(args.designDir).isDirectory()) {
    // listDocuments reads a missing zone as empty, so a wrong --design-dir would otherwise print zero cards and exit 0.
    throw new UsageError(`--design-dir is not a directory: ${args.designDir}`)
  }
  const scope = snapshotScope(args)
  const before = takeSnapshot(scope)
  const lines = MODE_FUNCTIONS[args.mode](args)
  const diff = diffSnapshots(before, takeSnapshot(scope))
  if (diff.length > 0) {
    process.stderr.write(`kanbangrep-oracle: the corpus changed while the oracle ran (X2):\n${diff.join("\n")}\n`)
    return 3
  }
  process.stdout.write(lines.map(canon).join("\n") + "\n")
  return 0
}

// Main only when run as a script, so a test can import the snapshot functions without running a mode.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = run(process.argv.slice(2))
  } catch (err) {
    if (!(err instanceof UsageError)) throw err
    process.stderr.write(`kanbangrep-oracle: ${err.message}\n`)
    process.exitCode = 2
  }
}
