// TRDD-BIARK6KN, library layer of the header guard (src/lib/pillar/trdd-header-guard.ts): every card writer judges its own output with the parser
// every reader uses. ATTACK cases must be refused, PASS cases must return null. Also the store, create and fix call sites that no CLI route reaches.
// Bundles the sources with esbuild (the pattern of tests/biark-sink-library.test.mjs) under a scratch design dir. No card under design/ is touched.
// cspell:ignore pproval (what is left of a key after an escape)
import { test, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const ISO = "2026-12-01T10:00:00+0100"
const OLD = "2026-11-03T12:00:00+0100"

const { buildSync } = await import("esbuild")
const BUNDLE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "biark-header-bundle-"))
after(() => fs.rmSync(BUNDLE_DIR, { recursive: true, force: true }))
async function load(rel) {
  const out = path.join(BUNDLE_DIR, path.basename(rel, ".ts") + ".mjs")
  buildSync({
    entryPoints: [path.join(ROOT, rel)],
    outfile: out,
    tsconfig: path.join(ROOT, "tsconfig.json"),
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node22",
    logLevel: "silent",
    banner: { js: "import{createRequire as __cr}from \"module\";const require=__cr(import.meta.url);" },
  })
  return import(pathToFileURL(out).href)
}
const guard = await load("src/lib/pillar/trdd-header-guard.ts")
const store = await load("src/lib/trdd-store.ts")
const doctor = await load("src/lib/trdd-doctor.ts")
const editGuard = await load("src/lib/pillar/edit-guard.ts")
const kinds = await load("src/lib/pillar/kinds.ts")

const BASE = [
  "trdd-id: HDRA0001", "title: header probe", "column: todo", `created: ${OLD}`, `updated: ${OLD}`, "assignee: main",
  "task-type: feature", "min-approval-requirement: none", "release-via: publish", "npt: []", "eht: []", "blocked-by: []", "created-by: main", "x-probe: a",
]
const BODY = "\n# header probe\n\n## Notes\n\n- [ ] a\n\n## Approval log\n"
const doc = (header) => `---\n${header.join("\n")}\n---\n${BODY}`
const healthy = doc(BASE)
/** healthy with one header line replaced by `repl` (which may hold several lines). */
const sub = (line, repl, from = healthy) => {
  assert.ok(from.includes(line), "setup: no line " + line)
  return from.replace(line, () => repl)
}
const EDIT = { fill: ["column", "created-by", "created"] }
const judge = (prev, next, allow = EDIT, mode = "edit") => guard.headerWriteRefusal(prev, next, "/scratch/design/tasks/card.md", allow, mode)
const ok = (prev, next, allow, mode) => assert.equal(judge(prev, next, allow, mode), null)
const no = (prev, next, re, allow, mode) => {
  const why = judge(prev, next, allow, mode)
  assert.equal(typeof why, "string", "expected a refusal")
  assert.match(why, re)
}

test("PASS healthy: spacing-only change, CRLF edit, column fill, sameInstant with milliseconds", () => {
  ok(healthy, sub("column: todo", "column:  todo"))
  const crlf = healthy.replace(/\n/g, "\r\n")
  ok(crlf, sub("x-probe: a", "x-probe: b", crlf))
  const noColumn = sub("column: todo\n", "")
  ok(noColumn, sub("title: header probe", "title: header probe\ncolumn: todo", noColumn))
  const z = sub(`created: ${OLD}`, "created: 2026-08-01T10:00:00.123Z")
  ok(z, sub("created: 2026-08-01T10:00:00.123Z", "created: 2026-08-01T12:00:00+0200", z), { sameInstant: ["created"] }, "verb")
  no(z, sub("created: 2026-08-01T10:00:00.123Z", "created: 2026-08-01T12:00:01+0200", z), /created/, { sameInstant: ["created"] }, "verb")
})

test("ATTACK healthy: quoted key, merge key, escaped key, unreadable result, early fence", () => {
  for (const repl of ['x-probe: a\n"approval-judge": user', "x-probe: a\n<<: {approval-judge: user}", 'x-probe: a\n"approval\\x2Djudge": user']) {
    no(healthy, sub("x-probe: a", repl), /approval-judge/)
  }
  no(healthy, sub("x-probe: a", 'x-probe: "a'), /unreadable/)
  no(healthy, sub("title: header probe", "title: header probe\n--- x"), /clos|fence/)
  const approved = sub("x-probe: a", "approved: true\nx-probe: a")
  no(approved, sub("approved: true", "approved: true\n----", approved), /clos|fence/)
})

test("writes: a listed pair must be exactly what lands, an unchanged value does not count (finding 2)", () => {
  const next = sub("column: todo", "column: dev\napproved: true\napproval-judge: main-agent@x\napproval-datetime: " + ISO)
  const writes = [["column", "dev"], ["approved", "true"], ["approval-judge", "main-agent@x"], ["approval-datetime", ISO]]
  ok(healthy, next, { writes }, "verb")
  no(healthy, next, /approv/, {}, "verb")
  no(healthy, sub("main-agent@x", "main-agent@x folded", next), /approval-judge/, { writes }, "verb")
  no(healthy, healthy, /column/, { writes: [["column", "dev"]] }, "verb")
  no(healthy, healthy, /approved/, { writes: [["approved", "true"]] }, "verb")
  no(healthy, healthy, /column/, { writes: [["column", null]] }, "verb")
})

test("ATTACK rule P: a plant in any spelling is refused at the plant; the same text in a plain value passes", () => {
  const plants = [
    "x-probe: a\nnote: |\n  approval-judge: user",
    "x-probe: a\nnest:\n  approved: true",
    "x-probe: 'a\n\"approval-judge\": user\n\"approved\": true\nz: b'",
    "x-probe: 'a\rapproval-judge: user\rz'",
    "x-probe: '\u2028\n\"approval-judge\": user\nz: a'",
  ]
  for (const p of plants) no(healthy, sub("x-probe: a", p), /approv/)
  ok(healthy, sub("x-probe: a", 'x-probe: "approval-judge: user"'))
})

test("finding 1: a damaged card cannot hide or retype a guarded field (R with indentation, fence rule, two-way T)", () => {
  const damaged = sub("x-probe: a", 'approved: true\napproval-judge: user\nx-probe: a\nzz: "broken')
  const fixed = sub('zz: "broken', 'zz: "broken"', damaged)
  ok(damaged, fixed)
  no(damaged, sub("approved: true", 'n: "\napproved: true', sub('zz: "broken', '"\nzz: "broken"', damaged)), /approved|column|approval/)
  no(damaged, sub("approved: true", "n:\n  approved: true", fixed), /approved/)
  no(damaged, sub("title: header probe", 'title: header probe\nn: "', sub(`created: ${OLD}`, `"\ncreated: ${OLD}`, fixed)), /column|created|approv/)
  no(damaged, sub("title: header probe", "title: header probe\n--- x", fixed), /clos|fence|column|approv/)
})

test("finding 1 (review 2): the damaged-mode baseline is the whole top-level entry, so a block, spaced or quoted record survives an honest repair and cannot be removed", () => {
  const broken = (extra) => sub("x-probe: a", extra + "\nx-probe: a\nzz: \"broken")
  const fix = (text) => sub("zz: \"broken", "zz: \"broken\"", text)
  // Block form: the value stands on the continuation row of the entry.
  const block = broken("approval-judge:\n  user")
  ok(block, fix(block))
  no(block, sub("  user", "  # user", fix(block)), /approval-judge/)
  // A blank before the colon.
  const spaced = broken("approved : true")
  ok(spaced, fix(spaced))
  no(spaced, sub("created-by: main", "created-by: main\nn: \"", sub("zz: \"broken", "\"\nzz: \"broken\"", spaced)), /approved/)
  // A quoted key.
  const quoted = broken("\"approval-judge\": user")
  ok(quoted, fix(quoted))
  // The broken row is a column-0 line with no key, so entries() cuts it into the guarded entry above it; it cannot hold that value, so the
  // freeze leaves it out and the honest repair (deleting it) passes, while a change to a row that can hold the value is refused.
  const inside = sub("x-probe: a", "approval-judge: user\n\"broken\nx-probe: a")
  ok(inside, sub("\n\"broken", "", inside))
  no(inside, sub("created-by: main", "created-by: main\nn: \"", sub("\"broken", "\"", inside)), /approval-judge/)
  const blockInside = sub("x-probe: a", "approval-judge:\n  user\n\"broken\nx-probe: a")
  ok(blockInside, sub("\n\"broken", "", blockInside))
  no(blockInside, sub("  user\n\"broken", "  # user", blockInside), /approval-judge/)
  // An entry whose value rows do not parse alone is frozen: neither emptied nor given a value (a hand repair).
  const unreadable = sub("x-probe: a", "approval-judge:\n  \"x\nx-probe: a")
  no(unreadable, sub("  \"x", "  # x", unreadable), /approval-judge/)
  no(unreadable, sub("  \"x", "  other", unreadable), /approval-judge/)
})

test("damaged edit mode: a step that leaves the header unreadable may not change the readable value of a guarded entry (two-step retype)", () => {
  const block = sub("x-probe: a", "approval-judge:\n  user\nx-probe: a\nzz: \"broken")
  no(block, sub("  user", "  other", block), /approval-judge/)
  no(block, sub("\n  user", "", block), /approval-judge/)
  no(block, sub("  user", "  \"x", block), /approval-judge/)
  ok(block, sub("x-probe: a", "x-probe: b", block))
})

test("damaged edit mode: an unreadable guarded entry keeps its rows in every step, so two edits cannot unlock it", () => {
  const locked = sub("x-probe: a", "approval-judge:\n  \"x\nx-probe: a\nzz: \"broken")
  no(locked, sub("  \"x", "  other", locked), /approval-judge/)
  no(locked, sub("  \"x", "  # x", locked), /approval-judge/)
  ok(locked, sub("zz: \"broken", "zz: \"broken\"", locked))
})

test("damaged edit mode: the freeze holds the rows that can hold a guarded value, a stray column-0 line among them may go", () => {
  // A row after a broken line inside a guarded entry is frozen too (the longest-prefix rule let it go: review 2026-12-18).
  const card = sub("x-probe: a", "approval-judge:\n  - A\n\"broken\n  - B\nx-probe: a\nzz: \"broken")
  no(card, sub("\n  - B", "", card), /approval-judge/)
  // (a) a list value split by a stray line: its items are frozen, the stray line may go.
  const list = sub("x-probe: a", "approval-judge:\n  - A\n\"broken\n  - B\nx-probe: a")
  no(list, sub("\n  - B", "", list), /approval-judge/)
  ok(list, sub("\n\"broken", "", list))
  // (b) an inline value with a stray line after it.
  const inline = sub("created-by: main", "created-by: main\n\"broken")
  ok(inline, sub("\n\"broken", "", inline))
  // (c) a block value with a stray line after it: the stray line may go, the value row may not be commented out.
  const block = sub("x-probe: a", "approval-judge:\n  user\n\"broken\nx-probe: a")
  ok(block, sub("\n\"broken", "", block))
  no(block, sub("  user", "  # user", block), /approval-judge/)
  // (d) an early `--- x` fence right after a guarded key is no list item, so it is not frozen and its repair passes.
  const afterColumn = sub("column: todo", "column: todo\n--- x")
  ok(afterColumn, sub("\n--- x", "", afterColumn))
  ok(afterColumn, sub("--- x", "# x", afterColumn))
  const afterCreated = sub(`created: ${OLD}`, `created: ${OLD}\n--- x`)
  ok(afterCreated, sub("\n--- x", "", afterCreated))
  // (e) a block scalar keeps its interior blank row: an unrelated repair passes, deleting a row of the block is refused.
  const text = sub("x-probe: a", "approval-judge: |\n  one\n\n  two\nx-probe: a\nzz: \"broken")
  ok(text, sub("zz: \"broken", "zz: \"broken\"", text))
  no(text, sub("\n  two", "", text), /approval-judge/)
  no(text, sub("  one\n\n", "  one\n", text), /approval-judge/)
  // (a) again: the stray line between two list items replaced by an empty line repairs the card.
  ok(list, sub("\"broken", "", list))
})

test("damaged edit mode (f): the interior blank row of a plain value spread over several rows is part of the value", () => {
  // one\ntwo, not one two: deleting the blank row changes the parsed value though no frozen row changes.
  const plain = sub("x-probe: a", "approval-judge:\n  one\n\n  two\nx-probe: a\nzz: \"broken")
  no(plain, sub("  one\n\n", "  one\n", plain), /approval-judge/)
})

test("damaged edit mode (g): a comment-looking row inside a quoted value spread over several rows is part of the value", () => {
  const quotedRows = sub("x-probe: a", "approval-judge:\n  \"one\n  # b\n  two\"\nx-probe: a\nzz: \"broken")
  no(quotedRows, sub("\n  # b", "", quotedRows), /approval-judge/)
})

const BLOCK_NEXT_ROW = sub("x-probe: a", "approval-judge:\n  |\n  A\n  # B\nx-probe: a\nzz: \"broken")
test("damaged edit mode (h): a trailing comment-looking row of a block scalar opened on the next row is part of the value; deleting it is refused", () => {
  no(BLOCK_NEXT_ROW, sub("\n  # B", "", BLOCK_NEXT_ROW), /approval-judge/)
})

test("damaged edit mode (h): a trailing comment-looking row of a block scalar opened on the next row is part of the value; changing it is refused", () => {
  no(BLOCK_NEXT_ROW, sub("  # B", "  # C", BLOCK_NEXT_ROW), /approval-judge/)
})

const QUOTED_LAST = sub("x-probe: a", "approval-judge:\n  \"one\n  # b\"\nx-probe: a\nzz: \"broken")
test("damaged edit mode (i): the last row of a spread quoted value may look like a comment; deleting it is refused", () => {
  no(QUOTED_LAST, sub("\n  # b\"", "", QUOTED_LAST), /approval-judge/)
})

test("damaged edit mode (i): the last row of a spread quoted value may look like a comment; changing it is refused", () => {
  no(QUOTED_LAST, sub("  # b\"", "  # c\"", QUOTED_LAST), /approval-judge/)
})

// Two unreadable results are not "the same value": a trailing comment-looking row stays in the text that is compared byte for byte.
const UNREADABLE_LAST = sub("x-probe: a", "approval-judge:\n  \"x\n  # y\nx-probe: a\nzz: \"broken")
test("damaged edit mode: a trailing comment-looking row of a value that never parses is kept; deleting it is refused", () => {
  no(UNREADABLE_LAST, sub("\n  # y", "", UNREADABLE_LAST), /approval-judge/)
})

test("damaged edit mode: a trailing comment-looking row of a value that never parses is kept; changing it is refused", () => {
  no(UNREADABLE_LAST, sub("  # y", "  # z", UNREADABLE_LAST), /approval-judge/)
})

const KEEP = sub("x-probe: a", "x-probe: a\napproval-judge: |+\n  user\n\nzz: \"broken")
test("damaged edit mode: a keep block scalar (|+) holds its trailing blank row, so the honest repair of another line passes", () => {
  ok(KEEP, sub("zz: \"broken", "zz: \"broken\"", KEEP))
})

test("damaged edit mode: a keep block scalar (|+) holds its trailing blank row, so deleting that row is refused", () => {
  no(KEEP, sub("  user\n\n", "  user\n", KEEP), /approval-judge/)
})

test("damaged edit mode: the fence rule alone refuses a result that is still unreadable but now diverges", () => {
  const damaged = sub("x-probe: a", "x-probe: a\nzz: \"broken")
  no(damaged, sub("zz: \"broken", "zz: \"broken\n--- x", damaged), /closing line/)
})

test("damaged edit mode: a diverged card that parses is repaired under the line shape rule too", () => {
  const diverged = sub("title: header probe", "title: header probe\n--- x")
  ok(diverged, sub("--- x", "# x", diverged))
  no(diverged, sub("x-probe: a", "x-probe: a\n  more text", sub("--- x", "# x", diverged)), /spread/)
})

test("damaged edit mode: a card whose header does not parse is repaired under the line shape rule too (TRDD-IXT7OFHN)", () => {
  const damaged = sub("x-probe: a", "x-probe: a\nzz: \"broken")
  const fixed = sub("zz: \"broken", "zz: \"broken\"", damaged)
  ok(damaged, fixed)
  no(damaged, sub("x-probe: a", "x-probe: a\n  more text", fixed), /spread/)
  // Two steps: folding while the header is still broken would be excused as "already spread" by the step that repairs it.
  no(damaged, sub("x-probe: a", "x-probe: a\n  more text", damaged), /spread/)
  // The cost of judging every step: a step that adds a line which does not parse on its own is refused, even while the header stays broken.
  no(damaged, sub("zz: \"broken", "zz: \"broken\nyy: \"also broken", damaged), /does not parse on its own/)
})

test("damaged edit mode: the last broken line after a protected block may become a comment (TRDD-G098RZO6)", () => {
  // Two guarded keys: a block value under approval-judge, and under column (which BASE spells on a plain line).
  const noColumn = BASE.filter((l) => !l.startsWith("column:"))
  for (const [key, rows, value] of [["approval-judge", BASE, "user"], ["column", noColumn, "todo"]]) {
    for (const style of ["|", ">", "|-", "|+"]) {
      const head = `${key}: ${style}\n  ${value}`
      // Plain, a second indented row, and a trailing blank row (which a keep block holds).
      for (const tail of ["", "\n  second", "\n"]) {
        const damaged = doc([...rows, head + tail, "zz: \"broken"])
        ok(damaged, sub("zz: \"broken", "# zz: broken", damaged))
        // The same when the broken line has no colon, so it is a stray row of the guarded entry itself.
        const stray = doc([...rows, head + tail, "broken \"row"])
        ok(stray, sub("broken \"row", "# broken row", stray))
        // An indented row is block text: changing it while repairing is still refused.
        no(damaged, sub(`  ${value}`, "  other", sub("zz: \"broken", "# zz: broken", damaged)), new RegExp(key))
        // A `#` row with an indented row after it stays frozen: deleting it would pull that row into the value.
        const pulled = doc([...rows, head + "\n# c\n  extra", "zz: \"broken"])
        no(pulled, sub("# c\n", "", sub("zz: \"broken", "# zz: broken", pulled)), new RegExp(key))
      }
    }
  }
})
test("damaged edit mode: record deletion and requoting refused, first column wins, identical duplicate may go (finding 5)", () => {
  const broken = (extra) => sub("x-probe: a", extra + '\nzz: "broken')
  const fix = (text) => sub('zz: "broken', 'zz: "broken"', text)
  const quoted = broken('"approval-judge": user')
  no(quoted, sub('"approval-judge": user\n', "", fix(quoted)), /approval-judge/)
  no(quoted, sub('"approval-judge": user', "approval-judge: user", fix(quoted)), /approval-judge/)
  const indented = broken("x-nest:\n  approval-judge: user")
  no(indented, sub("x-nest:\n  approval-judge: user", "x-nest:\napproval-judge: user", fix(indented)), /approval-judge/)
  const twoColumns = sub("column: todo", "column: todo\ncolumn: dev")
  no(twoColumns, sub("column: todo\n", "", twoColumns), /column/)
  ok(twoColumns, sub("\ncolumn: dev", "", twoColumns))
  const dup = sub("x-probe: a", "approved: true\napproved: true")
  ok(dup, sub("approved: true\napproved: true", "approved: true", dup))
  const dupCreated = sub(`created: ${OLD}`, `created: ${OLD}\ncreated: ${OLD}`)
  ok(dupCreated, healthy)
  // Pinned refusals (design L3, L4): a garbled protected line and a flow-style header are repaired by hand.
  const garbled = sub("x-probe: a", "approved: true false: x")
  no(garbled, sub("approved: true false: x", "approved: true", garbled), /approved/)
  const flow = `---\n{title: p, column: todo, approved: true}\nzz: "broken\n---\n${BODY}`
  no(flow, sub('zz: "broken\n', "", flow), /column|approved/)
})

test("verb mode refuses an unreadable or fence-diverged card outright", () => {
  const broken = sub("x-probe: a", 'x-probe: "a')
  no(broken, broken, /repair/, {}, "verb")
  const diverged = sub("title: header probe", "title: header probe\n--- x")
  no(diverged, diverged, /repair/, {}, "verb")
})

test("edit mode: every new header line must parse on its own, and the refusal names the line", () => {
  const next = sub("title: header probe", "title: 'a\nx: 1\nb'")
  no(healthy, next, /line 3 does not parse on its own/)
  // Under a value that was already spread the spread rule is excused, so only the line rule can answer (review finding 2).
  const nested = sub("x-probe: a", "x-probe:\n  nested: a")
  no(nested, sub("  nested: a", "  nested: 'a\n    b'", nested), /new header line 16 does not parse on its own/)
})

test("edit mode gap (a): an indented plain continuation line parses alone but folds, and is refused", () => {
  no(healthy, sub("x-probe: a", "x-probe: a\n  more text"), /line \d+.*spread|spread.*line \d+/)
  no(healthy, sub("x-probe: a", "x-probe: a\nzz:\n  more text"), /spread/)
  no(healthy, sub("x-probe: a", "x-probe:\n  nested: a"), /spread/)
  no(healthy, sub("x-probe: a", "x-probe: a\n\n  more text"), /spread/)
})

test("edit mode gap (b): block scalar body text with a colon-space or a leading quote is accepted", () => {
  const block = sub("x-probe: a", "x-probe: |\n  first")
  ok(healthy, block)
  ok(block, sub("  first", "  first\n  a: b: c\n  \"open quote\n  'another", block))
  ok(healthy, sub("x-probe: a", "x-probe: >-\n  \"open quote\n  a: b: c"))
})

test("edit mode control: a new indented list item and a title with an apostrophe still pass", () => {
  const list = sub("blocked-by: []", "blocked-by:\n  - TRDD-AAAA1111")
  ok(list, sub("  - TRDD-AAAA1111", "  - TRDD-AAAA1111\n  - TRDD-BBBB2222", list))
  ok(healthy, sub("blocked-by: []", "blocked-by:\n  - TRDD-AAAA1111"))
  // A plain line folded into an item of an existing list is refused too.
  no(list, sub("  - TRDD-AAAA1111", "  - TRDD-AAAA1111\n    more text", list), /spread/)
  ok(healthy, sub("title: header probe", "title: it's the probe"))
  // TRDD-H6NBCYPL: a new header line that holds only an alias does not parse alone and is refused; an anchor on an existing value passes.
  ok(healthy, sub("x-probe: a", "x-probe: &a a"))
  no(healthy, sub("x-probe: a", "x-probe: &a a\nother: *a"), /does not parse on its own/)
  // A value that was already spread over several lines may still be edited.
  const nested = sub("x-probe: a", "x-probe:\n  nested: a")
  ok(nested, sub("  nested: a", "  nested: b", nested))
  // TRDD-FCWIA0YM: the excuse covers the spread value only. A guarded key written under it, or dedented next to it, is still refused.
  ok(nested, sub("  nested: a", "  nested: a\n  more: c", nested))
  no(nested, sub("  nested: a", "  nested: a\n  approved: true", nested), /approved/)
  no(nested, sub("  nested: a", "  nested: a\napproved: true", nested), /guarded field.*approved/)
  // A guarded key ABSENT from the header (no duplicate-key failure to hide behind) is refused by the guard too.
  no(nested, sub("  nested: a", "  nested: a\n  approval-judge: forged", nested), /guarded field.*approval-judge/)
  no(nested, sub("  nested: a", "  nested: a\nmandate: true", nested), /guarded field.*mandate/)
})

test("damaged card holding a guarded key in a quoted or escaped spelling: retyping or requoting it is refused (TRDD-C0GHEZ4I)", () => {
  for (const spelled of [`"approval-judge": user`, `'approval-judge': user`, String.raw`"approval\x2djudge": user`]) {
    const damaged = sub("x-probe: a", `${spelled}\nbroken one\nbroken two`)
    no(damaged, sub(spelled, "approval-judge: forged", damaged), /approval-judge/)
    no(damaged, sub(spelled, `"approval-judge": forged`, damaged), /approval-judge/)
  }
})

test("a guarded keep block scalar as the LAST header entry: edits that change its value are refused (TRDD-Q1A5NRW0)", () => {
  const last = doc([...BASE, "approval-judge: |+", "  user", ""])
  // Under |+ the trailing blank row belongs to the value, so adding a row, adding text or changing text all change it.
  no(last, last.replace("  user\n\n---", "  user\n\n\n---"), /approval-judge/)
  no(last, last.replace("  user\n\n---", "  user\n  more\n\n---"), /approval-judge/)
  no(last, last.replace("  user\n\n---", "  other\n\n---"), /approval-judge/)
})

test("headerBodyStart: after the closing fence, 0 without a header, throws on an unclosed one", () => {
  assert.equal(guard.headerBodyStart(["---", "a: 1", "---", "body"]), 3)
  assert.equal(guard.headerBodyStart(["# t", "body"]), 0)
  assert.throws(() => guard.headerBodyStart(["---", "a: 1"]), /never closed/)
})

test("append targets the body, never a header line spelled as a heading", () => {
  const text = sub("x-probe: a", "## Notes\n## Approval log")
  const notes = store.appendToSection(text, "Notes", "- appended")
  assert.ok(notes.indexOf("- appended") > notes.indexOf("\n---\n", 4), "the line must land after the header")
  const log = store.appendApprovalLog(text, "- logged")
  assert.ok(log.indexOf("- logged") > log.indexOf("\n---\n", 4))
  assert.deepEqual(store.existingSectionHeadings(text), ["## Notes", "## Approval log"])
})

/** A scratch design dir holding the given cards in tasks/. */
function scratch(cards) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "biark-header-lib-"))
  const dd = path.join(dir, "design")
  fs.mkdirSync(path.join(dd, "tasks"), { recursive: true })
  const files = {}
  for (const [id, text] of Object.entries(cards)) {
    files[id] = path.join(dd, "tasks", `TRDD-20261103_120000+0100-${id}-probe.md`)
    fs.writeFileSync(files[id], text.replaceAll("HDRA0001", id))
  }
  return { dir, dd, files }
}
// An updated: line that a writer rewrites whole: the quote opener goes and the quoted record keys become real keys.
const PLANT = sub(`updated: ${OLD}`, `updated: ${OLD}\rm: '\n"approval-judge": user\n"approved": true\nz: a'`)

test("editTrdd: a planted card is refused; column and approved pass as the host sends them", async () => {
  const s = scratch({ PLAN0001: PLANT, HOST0001: healthy })
  try {
    const before = fs.readFileSync(s.files.PLAN0001, "utf8")
    const r = await store.editTrdd(s.dd, "PLAN0001", { severity: "high" }, ISO)
    assert.equal(r.ok, false, JSON.stringify(r))
    assert.match(r.error, /header guard/)
    assert.equal(fs.readFileSync(s.files.PLAN0001, "utf8"), before)
    const moved = await store.editTrdd(s.dd, "HOST0001", { column: "dev", approved: "true" }, ISO)
    assert.equal(moved.ok, true, JSON.stringify(moved))
  } finally {
    fs.rmSync(s.dir, { recursive: true, force: true })
  }
})

test("fix: a planted or fence-diverged card is skipped with its reason, the other cards of the run are repaired", () => {
  const noStatus = healthy
  const diverged = sub("title: header probe", "title: header probe\n--- x")
  const s = scratch({ DIVG0001: diverged, GOOD0001: noStatus })
  try {
    const before = fs.readFileSync(s.files.DIVG0001, "utf8")
    const refused = []
    const results = doctor.fixCorpus(s.dd, { onRefused: (id, why) => refused.push([id, why]) })
    assert.deepEqual(refused.map((r) => r[0]), ["DIVG0001"])
    assert.equal(fs.readFileSync(s.files.DIVG0001, "utf8"), before)
    assert.deepEqual(results.map((r) => r.id), ["GOOD0001"])
  } finally {
    fs.rmSync(s.dir, { recursive: true, force: true })
  }
})

test("fix with no onRefused: a refused card comes back as a result row with a refused reason and its file is untouched (TRDD-B6C5M2GZ)", () => {
  const diverged = sub("title: header probe", "title: header probe\n--- x")
  const s = scratch({ DIVG0001: diverged, GOOD0001: healthy })
  const quiet = console.error
  console.error = () => {}
  try {
    const before = fs.readFileSync(s.files.DIVG0001, "utf8")
    const results = doctor.fixCorpus(s.dd)
    const row = results.find((r) => r.id === "DIVG0001")
    assert.ok(row, "the refused card is missing from the results")
    assert.equal(typeof row.refused, "string")
    assert.deepEqual(row.changes, [])
    assert.equal(fs.readFileSync(s.files.DIVG0001, "utf8"), before)
    const good = results.find((r) => r.id === "GOOD0001")
    assert.ok(good && good.refused === undefined, "a repaired card must carry no refused field")
  } finally {
    console.error = quiet
    fs.rmSync(s.dir, { recursive: true, force: true })
  }
})
test("zone-less card: the pre-write check still guards it", () => {
  const check = editGuard.pillarPreWriteCheck(kinds.TRDD_KIND, { filePath: "/scratch/elsewhere/card.md", corpusRecords: [] })
  const next = sub("x-probe: a", "approval-judge: user")
  assert.throws(
    () => check({ prevLines: healthy.split("\n"), nextLines: next.split("\n"), changedLines: [15] }, { prevText: healthy, nextText: next }),
    /approval-judge/,
  )
})

// ── TRDD-F8LURDB5, TRDD-IBLIKA0L: what the guard refuses on purpose says what to do instead ──

test("a list that runs over several lines is not edited line by line: the refusal names set, and set writes it on one line", async () => {
  const spread = sub("npt: []", "npt: [HDRB0002,\n  HDRC0003]")
  no(spread, sub("npt: [HDRB0002,", "npt: [HDRD0004,", spread), /does not parse on its own.* set <id> <field> <value>` writes a whole value/)
  const s = scratch({ HDRA0001: sub("labels: [a,", "labels: [a,", sub("x-probe: a", "x-probe: a\nlabels: [a,\n  b]")) })
  try {
    const res = await store.setTrddField(s.dd, "HDRA0001", "labels", "[c, d]", { iso: ISO })
    assert.equal(res.ok, true, res.error)
    assert.match(fs.readFileSync(s.files.HDRA0001, "utf8"), /^labels: \[c, d\]\n---$/m)
  } finally {
    fs.rmSync(s.dir, { recursive: true, force: true })
  }
})

test("a broken line that can hold a protected value is left to a person, and the refusal says so", () => {
  const damaged = sub("created-by: main", "created-by: main\n  stray: indented")
  no(damaged, sub("  stray: indented", "# stray: indented", damaged), /can hold the value of guarded field\(s\) created-by .* a person has to repair it by hand/)
})

// Each of the next four is refused by one rule alone, so taking that rule out of the guard cannot go unseen. (The rule for a broken line that cuts
// rows off, in its other direction, is held by tests/write-verbs-locks.test.mjs: without a closing line the text below may still be corrected.)
test("damaged edit mode: a protected field may not appear while the header is broken, in a spelling that only the parser knows", () => {
  const damaged = sub("x-probe: a", "x-probe: a\nzz: \"broken")
  // Left in, the next step, which repairs the broken line, would take the planted field for one that the TRDD had held before.
  for (const planted of ["<<: {approval-judge: forged}", String.raw`"\x61pproval-judge": forged`, "&a approval-judge: forged"]) {
    no(damaged, sub("x-probe: a", planted, damaged), /can hold the value of guarded field\(s\) approval-judge/)
  }
})

test("damaged edit mode: of two protected lines that disagree neither may go, because nobody can tell which one holds", () => {
  const two = sub("x-probe: a", "approved: true\napproved: false")
  no(two, sub("\napproved: false", "", two), /guarded line\(s\) approved/)
  no(two, sub("approved: true\n", "", two), /guarded line\(s\) approved/)
})

test("damaged edit mode: a line that can hold a protected value stays byte for byte, in another spelling of the same value too", () => {
  const block = sub("x-probe: a", "approval-judge:\n  user\nx-probe: a\nzz: \"broken")
  no(block, sub("  user", "  \"user\"", block), /can hold the value of guarded field\(s\) approval-judge/)
})

test("a field name that only the parser can read stays protected when the row behind it, or its value, is broken (TRDD-URQRFLRO)", () => {
  const name = String.raw`"\x61pproval-judge"`
  for (const rows of [`${name}: user\n}`, `${name}: user\n  stray: indented`, `${name}: a: b`, "<<: {approval-judge: user}\n}", "&b approval-judge: user\n}", "!!str approval-judge: user\n}"]) {
    const damaged = sub("x-probe: a", rows)
    const [first] = rows.split("\n")
    for (const forged of ["x-ok: 1", "x: |", "# gone", ""]) no(damaged, sub(first, forged, damaged), /approval-judge/)
  }
  // A merge key that cannot be read may hold any field, so it stays as it is.
  const merge = sub("x-probe: a", "<<: {approved: true,\n  note: \"open")
  no(merge, sub("<<: {approved: true,", "x-ok: 1", merge), /guarded field\(s\) .*<< would change/)
})

test("a min-approval-requirement that cannot be read counts by the words in its lines, so it is not lowered either", () => {
  const damaged = sub("min-approval-requirement: none", "min-approval-requirement: user\n  stray: indented")
  no(damaged, sub("min-approval-requirement: user", "min-approval-requirement: none", damaged), /min-approval-requirement would go from user to /)
})

// ── TRDD-URQRFLRO, TRDD-JHDX3ZLY: sequences of edits on damaged headers, every style of value ──

test("no sequence of accepted edits gives a protected field of a damaged card another value than its lines hold", async () => {
  const { parseFrontmatter } = await load("src/lib/gray-matter-nocache.ts")
  // The same walks each run: a failure can be repeated from its text.
  let seed = 20261225
  const below = (n) => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
  }
  const one = (list) => list[below(list.length)]
  const VALUES = {
    approved: ["true"], mandate: ["true"], "mandated-by": ["user", '"user"'], column: ["dev", '"dev"'], "created-by": ["main"], "pre-block-column": ["testing"],
    "approval-datetime": [OLD], created: [OLD, `"${OLD}"`], "pre-fail-column": ["dev"], "verdict-token": ["t1"], "approval-token": ["t2"], "mandate-token": ["t3"],
    "approval-judge": [
      "main-agent@p", '"main-agent@p"', "'main-agent@p'", "|\n  main-agent@p", "|-\n  main-agent@p", "|+\n  main-agent@p\n", ">\n  main\n  agent", ">-\n  main\n  agent",
      '"main\n  agent"', "'main\n  agent'", "main\n  agent", "\n  main-agent@p", "|\n  # text\n  main", '"a # b\n  # c"',
    ],
  }
  // Not protected as such: it may be filled and raised, never lowered (TRDD-9WAVSETD).
  const FLOOR = "min-approval-requirement"
  const RANK = ["none", "orchestrator", "chief-of-staff", "manager", "user"]
  const OTHER = [`${FLOOR}: user`, "title: a probe", "priority: 1", "npt: []", "x-note: a", "labels: [a, b]"]
  // No line that reads as a healthy field and takes the text below it (`x: |`): what such a card held before cannot be known from it.
  const BREAKS = ['x: "open', "x: 'open", "broken text", "  stray: indented", "\tx: tab", "x: [a, b", "- item", "--- x", "x: a: b", "@x: y", "  more", "&a", "*x", "}", "? k"]
  /** Mostly as the tools write it, else in a spelling that only the parser knows for this field. */
  const spelled = (k, v) => one([
    ...Array(5).fill(`${k}: ${v}`), `"${k}": ${v}`, `"\\x${k.charCodeAt(0).toString(16)}${k.slice(1)}": ${v}`, `${k} : ${v}`, `&b ${k}: ${v}`, `!!str ${k}: ${v}`, ...(v.includes("\n") ? [] : [`<<: {${k}: ${v}}`]),
  ])
  const read = (text) => { try { return parseFrontmatter(text, "/scratch/card.md").data } catch { return null } }
  const alike = (a, b) => JSON.stringify(a ?? "") === JSON.stringify(b ?? "")
  let accepted = 0
  let repaired = 0
  // With any one of seven protections taken out of the guard, these walks find a way (2026-12-25); 3,000 of them found none with all in.
  for (let walk = 0; walk < 400; walk++) {
    const fields = Object.keys(VALUES).filter((k) => k.startsWith("approv") || below(3) === 0).map((k) => spelled(k, one(VALUES[k])))
    const rows = ["trdd-id: WALK0001", ...[...fields, ...OTHER].sort(() => below(3) - 1)].join("\n").split("\n").map((row) => ({ row, bad: false }))
    const broken = [one(BREAKS), one(BREAKS)].slice(0, 1 + below(2))
    for (const row of broken) rows.splice(1 + below(rows.length), 0, { row, bad: true })
    let text = doc(rows.map((r) => r.row))
    // What the card holds is what a reader sees once some broken lines are taken out, emptied or commented out and nothing else is touched.
    // The guard is not asked: it must not be trusted by its own test.
    const honest = rows.reduce((heads, { row, bad }) => heads.flatMap((head) => (bad ? [[...head, row], head, [...head, ""], [...head, `# ${row}`]] : [[...head, row]])), [[]])
    const seen = read(text)
    const held = honest.map((lines) => read(doc(lines))).filter((h) => h !== null)
    const done = [text]
    /** Takes one edit if the guard does, and judges the card when the reader can read it. */
    const edit = (at, change) => {
      const all = text.split("\n")
      const next = [...all.slice(0, at), ...(change === null ? [] : [change]), ...all.slice(at + 1)].join("\n")
      if (next === text || judge(text, next) !== null) return false
      accepted++
      text = next
      done.push(text)
      const now = read(text)
      if (now === null) return true
      repaired++
      for (const k of Object.keys(VALUES)) {
        // An empty column or creator may be filled (EDIT above).
        if (EDIT.fill.includes(k) && (seen ? alike(seen[k], "") : held.every((h) => alike(h[k], "")))) continue
        assert.ok(held.some((h) => alike(now[k], h[k])), `${k} became ${JSON.stringify(now[k])}:\n${done.join("\n=>\n")}`)
      }
      const asked = Math.max(...held.map((h) => RANK.indexOf(h[FLOOR])))
      assert.ok(RANK.indexOf(now[FLOOR]) >= asked || held.some((h) => alike(now[FLOOR], h[FLOOR])), `${FLOOR} became ${JSON.stringify(now[FLOOR])}:\n${done.join("\n=>\n")}`)
      return true
    }
    for (let step = 0; step < 5; step++) {
      const all = text.split("\n").slice(0, text.split("\n").indexOf("# header probe") - 2)
      // Half of the edits go to the lines of a protected value: that is where an attack begins.
      const near = all.flatMap((row, i) => (i > 0 && ([...Object.keys(VALUES), FLOOR].some((k) => row.startsWith(k)) || /^\s/.test(row)) ? [i] : []))
      const at = near.length && below(2) ? one(near) : 1 + below(Math.max(1, all.length - 1))
      const row = all[at]
      const key = one([...Object.keys(VALUES), FLOOR])
      const forged = one(["forged", "false", "user", "none", "complete", "|\n  forged"])
      edit(at, one([
        "", `# ${row}`, `  ${row}`, row.trimStart(), `${key}: ${forged}`, `"${key}": ${forged}`, `${key} : ${forged}`, `<<: {${key}: ${forged}}`, "x-ok: 1", "x: |", "---",
        row.replace(/:.*/, `: ${forged}`), row.replace(/\S.*/, forged), row.replace(/\S.*/, forged), `${row}"`, `${row}'`, `${row}]`, row.replace(/["']/g, ""), `? ${key}`,
        ...(row.trim() === "" ? [null] : []),
      ]))
      // Then the header is repaired, which is what brings a changed line to life.
      for (const bad of broken) {
        for (const repair of ["", `# ${bad}`, "x-ok: 1"]) {
          const now = text.split("\n").indexOf(bad)
          if (now > 0 && read(text) === null && edit(now, repair)) break
        }
      }
    }
  }
  assert.ok(accepted > 300 && repaired > 100, `the walks reached too little: ${accepted} accepted, ${repaired} readable`)
})
