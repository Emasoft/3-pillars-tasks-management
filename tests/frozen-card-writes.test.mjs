// frozen card writes (TRDD rule: a terminal column is frozen after the transition that made it terminal).
// A card in column complete must refuse set, append and check-box writes: a non-zero exit and not one byte changed.
// Controls that the rule still allows (superseded-by, the Approval log, eht on an open card) must exit 0.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus minted with new, the same setup as
// tests/move-derived-flag-gate.test.mjs. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = process.env.THREEP_TRDDGREP_DIST || path.join(ROOT, "bin", "lib", "trddgrep.mjs")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
let T, DD

function cli(args, input) {
  const r = spawnSync(NODE, [DIST, "--design-dir", DD, ...args], { encoding: "utf8", input, env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "")
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
/** Mint a card with `new`; a freshly minted card lints clean. */
function mint(title) {
  const r = cli(["new", "--title", title, "--task-type", "feature", "--author", "user"])
  assert.equal(r.status, 0, `new ${title}: ${r.stdout}${r.stderr}`)
  return /created (\w{8})/.exec(r.stdout)[1]
}
/** Where the card with this id sits now: its zone folder and file. */
function locate(id) {
  for (const zone of ["proposals", "tasks", "archived"]) {
    const dir = path.join(DD, zone)
    const hit = fs.readdirSync(dir).find((n) => n.includes(`-${id}-`))
    if (hit) return { zone, file: path.join(dir, hit) }
  }
  return null
}
/** Mint a card, then rewrite only its column: line with node fs (the card stays in tasks/). */
function mintAt(title, column) {
  const id = mint(title)
  const file = locate(id).file
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^column: .*$/m, `column: ${column}`))
  return id
}
/** Give a card one unticked box under ## Done when, with node fs; the rest of the body is untouched. */
function addBox(id) {
  const file = locate(id).file
  const text = fs.readFileSync(file, "utf8")
  fs.writeFileSync(file, text.includes("## Done when") ? text.replace("## Done when", "## Done when\n\n- [ ] item") : `${text}\n## Done when\n\n- [ ] item\n`)
}
/** The card file bytes, to prove a refused write changed nothing. */
function bytesOf(id) {
  return fs.readFileSync(locate(id).file)
}

test("control: move to dev reopens a complete card with exit 0", () => {
  const id = mintAt("control reopen card", "complete")
  const r = cli(["move", id, "dev"])
  assert.match(fs.readFileSync(locate(id).file, "utf8"), /^column: dev$/m)
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

test("control: fix on a complete card that lacks derived true writes derived true, exit 0", () => {
  const P = mint("control fix parent")
  const C = mint("control fix child")
  const s1 = cli(["set", C, "parent-trdd", P])
  assert.equal(s1.status, 0, `set parent-trdd: ${s1.stdout}${s1.stderr}`)
  const s2 = cli(["set", P, "eht", `[${C}]`])
  assert.equal(s2.status, 0, `set eht: ${s2.stdout}${s2.stderr}`)
  const file = locate(C).file
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^column: .*$/m, "column: complete"))
  assert.doesNotMatch(fs.readFileSync(locate(C).file, "utf8"), /^derived: true$/m)
  const f = cli(["fix", C])
  assert.equal(f.status, 0, `${f.stdout}${f.stderr}`)
  assert.match(fs.readFileSync(locate(C).file, "utf8"), /^derived: true$/m)
})

test("frozen: edit --expect and --replace on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen edit card", "complete")
  addBox(id)
  const before = bytesOf(id)
  const line = String(before).split("\n").indexOf("- [ ] item") + 1
  assert.ok(line > 0, "the box line is in the card")
  const r = cli(["edit", id, "--at-line", String(line), "--expect", "- [ ] item", "--replace", "- [ ] other"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused edit wrote")
})

test("frozen: set eht on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen eht card", "complete")
  const before = bytesOf(id)
  const r = cli(["set", id, "eht", "[]"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused set wrote")
})

test("frozen: set title on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen title card", "complete")
  const before = bytesOf(id)
  const r = cli(["set", id, "title", "x"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused set wrote")
})

test("frozen: append Notes on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen append card", "complete")
  fs.appendFileSync(locate(id).file, "\n## Notes\n\nold\n")
  const before = bytesOf(id)
  const r = cli(["append", id, "Notes", "x"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused append wrote")
})

test("frozen: check-box 1 on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen check-box card", "complete")
  addBox(id)
  const before = bytesOf(id)
  const r = cli(["check-box", id, "1"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused check-box wrote")
})

test("control: set superseded-by on a complete card exits 0", () => {
  const id = mintAt("control superseded card", "complete")
  const other = mint("control other card")
  const r = cli(["set", id, "superseded-by", other])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

test("control: append to the Approval log of a complete card exits 0", () => {
  const id = mintAt("control approval card", "complete")
  const r = cli(["append", id, "Approval log", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

test("control: set eht on a card still in dev exits 0", () => {
  const id = mintAt("control dev card", "dev")
  const r = cli(["set", id, "eht", "[]"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

/** The card as text. */
const textOf = (id) => fs.readFileSync(locate(id).file, "utf8")
/** The first card line that starts with `start`. */
const lineStarting = (id, start) => textOf(id).split("\n").find((l) => l.startsWith(start))
const OLD_STAMP = "updated: 2020-01-01T00:00:00+0100"
/** A complete card with an old updated: stamp (so the edit stamp always differs), a false state claim and an Approval log. */
function finishedCard(title) {
  const id = mintAt(title, "complete")
  const text = textOf(id).replace(/^updated: .*$/m, `${OLD_STAMP}\nsuperseded-by: []`)
  fs.writeFileSync(locate(id).file, `${text}\n**Status:** Not started\n\n## Approval log\n\n- old\n`)
  return id
}
/** `edit` of the whole line `from` into `to`. */
function editLine(id, from, to, ...extra) {
  const line = textOf(id).split("\n").indexOf(from) + 1
  assert.ok(line > 0, `the card has the line ${from}`)
  return cli(["edit", id, "--at-line", String(line), "--expect", from, "--replace", to, ...extra])
}
/** A refused write: non-zero exit and not one byte changed. */
function assertRefused(id, write) {
  const before = bytesOf(id)
  const r = write()
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused write wrote")
  return r
}

/** The same `edit`, refused both with and without --no-bump. */
function assertEditRefused(id, from, to) {
  return [[], ["--no-bump"]].map((extra) => assertRefused(id, () => editLine(id, from, to, ...extra)))
}

test("edit: a blank line above column: on a broken finished card does not unfreeze the body", () => {
  const id = brokenHeaderCard("blank above column card")
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^column: /m, "\ncolumn: "))
  assertEditRefused(id, "- old", "- new")
})

test("edit: an unclosed finished card with no blank line before its title heading keeps its body frozen", () => {
  const id = unclosedCard("no blank card", null)
  fs.writeFileSync(locate(id).file, textOf(id).replace(/\n\n# /, "\n# "))
  assertEditRefused(id, "- old", "- new")
})

/** A finished card whose closing --- is replaced by `closer` (null removes the line), with `tail` appended to the body. */
function unclosedCard(title, closer, tail = "") {
  const id = finishedCard(title)
  const lines = textOf(id).split("\n")
  const at = lines.indexOf("---", 1)
  if (closer === null) lines.splice(at, 1)
  else lines[at] = closer
  fs.writeFileSync(locate(id).file, lines.join("\n") + tail)
  return id
}
const LATER_FENCE = "\n---\n\nafter the rule\n"

test("edit: the body of a finished card with a missing closing --- is refused", () => {
  for (const tail of ["", LATER_FENCE]) assertEditRefused(unclosedCard("no closer card", null, tail), "- old", "- new")
})

test("edit: a missing closing --- cannot be restored by edit", () => {
  const id = unclosedCard("no closer restore card", null)
  fs.writeFileSync(locate(id).file, textOf(id).replace("\n\n", "\n \n"))
  assertEditRefused(id, " ", "---")
})

for (const [label, tail] of [["with a later --- in the body", LATER_FENCE], ["with no later ---", ""]]) {
  test(`edit: a mistyped closing --- ${label} leaves the body frozen and cannot be restored by edit`, () => {
    const id = unclosedCard("mistyped closer card", "-- -", tail)
    assertEditRefused(id, "- old", "- new")
    assertEditRefused(id, "-- -", "---")
  })
}

/** A finished card with one extra header line after the line starting with `key`. */
function cardWithHeaderLine(title, key, extraLine) {
  const id = finishedCard(title)
  fs.writeFileSync(locate(id).file, textOf(id).replace(new RegExp(`^${key}:.*$`, "m"), (line) => `${line}\n${extraLine(line)}`))
  return id
}
/** `edit` of the first line `from` into an empty line, which must succeed. */
function emptyLine(id, from) {
  const r = editLine(id, from, "", "--allow-empty-replace")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
}

for (const key of ["title", "column"]) {
  test(`edit: a duplicated ${key}: on a finished card is repaired by emptying one line, then the body is frozen`, () => {
    const id = cardWithHeaderLine("duplicated key card", key, (line) => line)
    emptyLine(id, lineStarting(id, `${key}:`))
    assert.equal(textOf(id).split("\n").filter((l) => l.startsWith(`${key}:`)).length, 1)
    assertEditRefused(id, "- old", "- new")
  })
}

test("edit: a duplicated updated: can be emptied, the only updated: cannot", () => {
  const id = cardWithHeaderLine("duplicated updated card", "updated", () => "updated: 2021-01-01T00:00:00+0100")
  const r = editLine(id, "updated: 2021-01-01T00:00:00+0100", "", "--allow-empty-replace", "--no-bump")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  const broken = brokenHeaderCard("only updated card")
  assertRefused(broken, () => editLine(broken, OLD_STAMP, "", "--allow-empty-replace", "--no-bump"))
  // The only updated: line is the broken one, so emptying it would make the header parse: only the stamp check can refuse it.
  const junk = finishedCard("only junk updated card")
  fs.writeFileSync(locate(junk).file, textOf(junk).replace(OLD_STAMP, "updated: a: b"))
  assertRefused(junk, () => editLine(junk, "updated: a: b", "", "--allow-empty-replace", "--no-bump"))
})

test("edit: a finished card with two broken header lines takes no first repair", () => {
  const id = cardWithHeaderLine("two broken lines card", "title", () => "owner: a: b")
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^title: .*$/m, "title: probe: broken"))
  for (const [from, to] of [["title: probe: broken", "title: probe repaired"], ["owner: a: b", "owner: probe"]]) assertEditRefused(id, from, to)
})

test("edit: the closing --- of a finished card whose header does not parse cannot be changed", () => {
  const id = brokenHeaderCard("broken fence card")
  const closing = textOf(id).split("\n").indexOf("---", 1) + 1
  for (const extra of [[], ["--no-bump"]]) {
    for (const to of ["----", "# gone"]) {
      assertRefused(id, () => cli(["edit", id, "--at-line", String(closing), "--expect", "---", "--replace", to, ...extra]))
    }
  }
  // The repair of the last header line into a closing line moves the closing line up: only the closing-line check can refuse it.
  const last = cardWithHeaderLine("moved fence card", "approval-datetime", () => "owner: a: b")
  for (const extra of [[], ["--no-bump"]]) assertRefused(last, () => editLine(last, "owner: a: b", "---", ...extra))
})

test("edit: a junk header line of a finished card can be repaired, then the body is frozen", () => {
  const id = cardWithHeaderLine("broken keyless card", "title", () => "[junk")
  const r = editLine(id, "[junk", "# junk removed")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assertEditRefused(id, "- old", "- new")
})

/** A finished card whose header does not parse: the title has a second unquoted colon. */
function brokenHeaderCard(title) {
  const id = finishedCard(title)
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^title: .*$/m, "title: probe: broken"))
  return id
}

test("edit: the broken title line of a finished card whose header does not parse can be repaired", () => {
  for (const extra of [[], ["--no-bump"]]) {
    const id = brokenHeaderCard("broken repair card")
    const r = editLine(id, "title: probe: broken", "title: probe repaired", ...extra)
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
    assert.equal(lineStarting(id, "title:"), "title: probe repaired")
  }
})

test("edit: while the header of a finished card does not parse, no field but the broken one can be changed (TRDD-4ZDR6XLJ)", () => {
  const id = brokenHeaderCard("broken field card")
  assertEditRefused(id, lineStarting(id, "task-type:"), "task-type: docs")
  assertEditRefused(id, lineStarting(id, "assignee:"), "assignee: user")
})

test("edit: a body line of a finished card whose header does not parse is refused", () => {
  assertEditRefused(brokenHeaderCard("broken body card"), "- old", "- new")
})

test("edit: once the header of a finished card is repaired, the body is frozen again", () => {
  const id = brokenHeaderCard("broken then repaired card")
  const r = editLine(id, "title: probe: broken", "title: probe repaired")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assertEditRefused(id, "- old", "- new")
})

test("edit: the header repair of a finished card cannot move the column, add lines or write a future updated:", () => {
  const id = brokenHeaderCard("broken guard card")
  assertEditRefused(id, "column: complete", "column: dev")
  assertEditRefused(id, "title: probe: broken", "title: probe repaired\nsmuggled-field: yes")
  assertEditRefused(id, OLD_STAMP, "updated: 2099-01-01T00:00:00+0100")
  // The line repaired is the broken one, so only the finished-column check or the header guard (dup: both refuse it) and the stamp
  // check (junk) can refuse these.
  const dup = finishedCardAs("duplicate column card", "column: complete\ncolumn: dev")
  for (const extra of [[], ["--no-bump"]]) assertRefused(dup, () => editLine(dup, "column: complete", "", "--allow-empty-replace", ...extra))
  const junk = finishedCard("junk stamp card")
  fs.writeFileSync(locate(junk).file, textOf(junk).replace(OLD_STAMP, "updated: a: b"))
  assertRefused(junk, () => editLine(junk, "updated: a: b", "updated: 2099-01-01T00:00:00+0100", "--no-bump"))
})

/** Moves a finished card with a quoted column into archived/, with node fs. */
function archivedQuotedCard(title) {
  const id = finishedCardAs(title, 'column: "complete"')
  const { file } = locate(id)
  fs.renameSync(file, path.join(DD, "archived", path.basename(file)))
  return id
}

test("edit: a correction to a claim that disagrees with a quoted column is refused", () => {
  const id = finishedCardAs("quoted refused card", 'column: "complete"')
  assertEditRefused(id, "**Status:** Not started", "**Status:** dev")
})

test("edit: an archived card with a quoted column takes the true correction", () => {
  const id = archivedQuotedCard("archived quoted correction card")
  const r = editLine(id, "**Status:** Not started", "**Status:** Complete", "--no-bump")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(textOf(id), /^\*\*Status:\*\* Complete$/m)
})

test("edit: an archived card with a quoted column refuses a disagreeing correction", () => {
  const id = archivedQuotedCard("archived quoted refused card")
  assertEditRefused(id, "**Status:** Not started", "**Status:** dev")
})

test("append: a line that starts with # but is no heading still appends to the Approval log of a finished card", () => {
  const id = finishedCard("append hash number card")
  const r = cli(["append", id, "Approval log", "#65 closed"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(textOf(id), /^#65 closed$/m)
})

/** A finished card whose column: line is rewritten to `columnLines`, with node fs. */
function finishedCardAs(title, columnLines) {
  const id = finishedCard(title)
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^column: .*$/m, columnLines))
  return id
}

for (const [label, columnLines] of [
  ["a double-quoted column", 'column: "complete"'],
  ["a single-quoted column", "column: 'complete'"],
  ["a column with a trailing comment", "column: complete # done"],
  ["a quoted column on a header that does not parse", 'column: "complete"\nbroken: [unclosed'],
]) {
  test(`edit: the body of a finished card with ${label} is refused`, () => {
    assertEditRefused(finishedCardAs("quoted column card", columnLines), "- old", "- new")
  })
}

test("edit: a false state claim on a finished card with a quoted column can still be corrected", () => {
  const id = finishedCardAs("quoted correction card", 'column: "complete"')
  const r = editLine(id, "**Status:** Not started", "**Status:** Complete")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(textOf(id), /^\*\*Status:\*\* Complete$/m)
})

test("edit: correcting a false state claim by removing it succeeds with the updated: stamp", () => {
  const id = finishedCard("removal correction card")
  const r = editLine(id, "**Status:** Not started", "", "--allow-empty-replace")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.doesNotMatch(textOf(id), /Not started/)
  assert.notEqual(lineStarting(id, "updated:"), OLD_STAMP)
})

test("append: a code fence or an HTML opener under the Approval log of a finished card is refused", () => {
  const id = finishedCard("append fence card")
  for (const text of ["```", "```js", "  ~~~", "<!-- hidden", "<details>"]) {
    assertRefused(id, () => cli(["append", id, "Approval log", text]))
  }
})

test("append: a heading or a setext underline under the Approval log of a finished card is refused", () => {
  const id = finishedCard("append heading card")
  for (const text of ["## Anything", "# Title", "  ### indented", "---", "===", "-"]) {
    // A lone `-` as an argument stands for stdin (TRDD-GBWYK8AD), so the texts arrive that way too, and an empty stdin is refused.
    if (text !== "-") assertRefused(id, () => cli(["append", id, "Approval log", text]))
    assertRefused(id, () => cli(["append", id, "Approval log", "-"], `${text}\n`))
  }
  assertRefused(id, () => cli(["append", id, "Approval log", "-"], ""))
})

test("append: a normal \"- ...\" line still appends to the Approval log of a finished card", () => {
  const id = finishedCard("append dash line card")
  const r = cli(["append", id, "Approval log", "- 2026-01-01 approved # and more"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(textOf(id), /^- 2026-01-01 approved # and more$/m)
})

test("edit: correcting a false state claim succeeds although edit also stamps updated:", () => {
  const id = finishedCard("correction card")
  const r = editLine(id, "**Status:** Not started", "**Status:** Complete")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(textOf(id), /^\*\*Status:\*\* Complete$/m)
  assert.notEqual(lineStarting(id, "updated:"), OLD_STAMP)
})

test("edit: correcting a false state claim with --no-bump succeeds and keeps updated:", () => {
  const id = finishedCard("no bump correction card")
  const r = editLine(id, "**Status:** Not started", "**Status:** Complete", "--no-bump")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(textOf(id), /^\*\*Status:\*\* Complete$/m)
  assert.equal(lineStarting(id, "updated:"), OLD_STAMP)
})

test("edit: superseded-by: on a finished card is refused and the message names the set command", () => {
  const id = finishedCard("edit superseded card")
  for (const r of assertEditRefused(id, "superseded-by: []", "superseded-by: [TRDD-AAAAAAAA]")) assert.match(`${r.stdout}${r.stderr}`, /set <id> superseded-by/)
})

test("edit: adding an Approval log line on a finished card is refused and the message names the append command", () => {
  const id = finishedCard("edit approval card")
  for (const r of assertEditRefused(id, "- old", "- old\n- new")) assert.match(`${r.stdout}${r.stderr}`, /append <id> "Approval log"/)
})

test("edit: a replacement that adds lines is refused, on the updated: line and on a corrected claim", () => {
  const id = finishedCard("edit smuggle card")
  assertEditRefused(id, OLD_STAMP, "updated: 2026-01-01T00:00:00+0100\nsmuggled-field: yes")
  assertEditRefused(id, "**Status:** Not started", "**Status:** Complete\n\n## Smuggled")
  assertEditRefused(id, "**Status:** Not started", "**Status:**\nComplete, and a second line")
})

test("edit: a future or junk updated: value on a finished card is refused", () => {
  const id = finishedCard("edit future card")
  assertEditRefused(id, OLD_STAMP, "updated: 2099-01-01T00:00:00+0100")
  assertEditRefused(id, OLD_STAMP, "updated: soon")
  assertEditRefused(id, OLD_STAMP, "updated: 2021-01-01")
})

test("set superseded-by on a finished card succeeds and writes the value", () => {
  const id = finishedCard("set superseded card")
  const other = mint("set superseded other")
  const r = cli(["set", id, "superseded-by", `[TRDD-${other}]`])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(lineStarting(id, "superseded-by:"), `superseded-by: [TRDD-${other}]`)
})

test("set superseded-by refuses prose and a wrong-length id, and leaves the card unchanged (TRDD-GJDICB30)", () => {
  const id = finishedCard("set superseded prose card")
  for (const bad of ["some free prose here", "[TRDD-ABC]", "TRDD-ABCD12345", "a; b", "[ABCD1234", "12345678", "[12345678]", ""]) {
    const before = lineStarting(id, "superseded-by:")
    const r = cli(["set", id, "superseded-by", bad])
    assert.equal(r.status, 2, `${bad}: ${r.stdout}${r.stderr}`)
    assert.match(`${r.stdout}${r.stderr}`, /not an id list|not balanced|read as a number|is empty/)
    assert.equal(lineStarting(id, "superseded-by:"), before)
  }
})

test("set updated on a finished card succeeds and writes the given value", () => {
  const id = finishedCard("set updated card")
  const r = cli(["set", id, "updated", "2021-02-03T04:05:06+0100"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(lineStarting(id, "updated:"), "updated: 2021-02-03T04:05:06+0100")
})

test("set updated to a future date is refused, with and without --no-bump", () => {
  const id = finishedCard("set future card")
  assertRefused(id, () => cli(["set", id, "updated", "2099-01-01T00:00:00+0100"]))
  assertRefused(id, () => cli(["set", id, "updated", "2099-01-01T00:00:00+0100", "--no-bump"]))
})

test("append to the Approval log of a finished card succeeds and writes the line", () => {
  const id = finishedCard("append approval card")
  const r = cli(["append", id, "Approval log", "a new entry"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(textOf(id), /a new entry/)
})
// The broken-card rule: on a header that does not parse or is not closed, a finished column: line ANYWHERE freezes the card, and edit
// takes only a repair above an intact closing --- that makes the header parse.
test("edit: a comment after the opening --- does not unfreeze the body of an unclosed finished card", () => {
  const id = unclosedCard("comment no closer card", null)
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^---\n/, "---\n# x\n"))
  assertEditRefused(id, "- old", "- new")
  // A plain body line: the list line above is also held by the header guard's freeze, this one only by the rule.
  assertEditRefused(id, "**Status:** Not started", "**Status:** Complete")
})

test("edit: a comment above column: of a broken closed card keeps the body and the title line frozen", () => {
  for (const [at, to] of [[/^column: /m, "\n# x\ncolumn: "], [/^---\n/, "---\n# x\n"]]) {
    const id = brokenHeaderCard("comment closed card")
    fs.writeFileSync(locate(id).file, textOf(id).replace(at, to))
    assertEditRefused(id, "- old", "- new")
    assertEditRefused(id, "title: probe: broken", "title: probe repaired")
  }
})

test("edit: with a comment that has no space after the # the title of a broken closed card can be repaired", () => {
  const id = brokenHeaderCard("spaceless comment card")
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^column: /m, "\n#x\ncolumn: "))
  assertEditRefused(id, "- old", "- new")
  const r = editLine(id, "title: probe: broken", "title: probe repaired")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assertEditRefused(id, "- old", "- new")
})

test("edit: writing --- over a body line or a blank line of an unclosed finished card is refused", () => {
  const id = unclosedCard("fence write card", null)
  fs.writeFileSync(locate(id).file, textOf(id).replace("\n\n", "\n \n"))
  for (const from of [" ", "- old", "**Status:** Not started"]) assertEditRefused(id, from, "---")
})

test("edit: body lines before a later --- of a card with a missing closing --- are not repairable header lines", () => {
  for (const body of ["\nnote: a: b\n\n# Title\n", "\n# Title\n\nnote: a: b\n"]) {
    const id = unclosedCard("later fence card", null)
    const header = textOf(id).slice(0, textOf(id).indexOf("\n\n"))
    fs.writeFileSync(locate(id).file, `${header}\n${body}\n---\n\nafter the rule\n`)
    assertEditRefused(id, "note: a: b", "note: rewritten")
  }
})

test("edit: a finished column with an unterminated or a stray quote keeps the body frozen", () => {
  for (const column of ['column: "complete', "column: 'complete", 'column: complete"\nbroken: [unclosed', 'column: "complete # done']) {
    assertEditRefused(finishedCardAs("stray quote card", column), "- old", "- new")
  }
})

test("edit: changing a guarded field instead of repairing a broken finished card is refused", () => {
  const stamp = "approval-datetime: 2020-01-01T00:00:00+0100"
  const other = "approval-datetime: 2021-01-01T00:00:00+0100"
  const id = cardWithHeaderLine("guarded field card", "title", () => stamp)
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^title: .*$/m, "title: probe: broken"))
  assertEditRefused(id, stamp, other)
  // Here the header would parse afterwards: only the header guard can refuse it.
  assertEditRefused(cardWithHeaderLine("planted field card", "title", () => "[junk"), "[junk", other)
  // The broken line is a guarded field no frontmatter rule polices (approved:), so its repair alone makes the header parse: only the
  // header guard can refuse it.
  const own = finishedCard("guarded broken field card")
  fs.writeFileSync(locate(own).file, textOf(own).replace(/^approved: .*$/m, "approved: true x: y"))
  assertEditRefused(own, "approved: true x: y", "approved: false")
})

test("edit: the body of a broken open card can still be changed", () => {
  const id = mintAt("broken open card", "dev")
  fs.writeFileSync(locate(id).file, `${textOf(id).replace(/^title: .*$/m, "title: probe: broken")}\n## Notes\n\n- old\n`)
  const r = editLine(id, "- old", "- new")
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(textOf(id), /^- new$/m)
})

/** The output of `move` and of `fix` on a card whose header does not parse, both refused with the bytes unchanged. */
function unparsedRefusals(id) {
  return [["move", id, "dev"], ["fix", id]].map((args) => {
    const r = assertRefused(id, () => cli(args))
    return `${r.stdout}${r.stderr}`
  })
}

test("move and fix: a broken finished card is offered edit only as a maybe", () => {
  for (const out of unparsedRefusals(brokenHeaderCard("maybe message card"))) {
    assert.match(out, /a single broken header line may be repairable with/)
    assert.match(out, /it may be repairable with edit, otherwise repair the file by hand.*--at-line/)
    assert.doesNotMatch(out, /can repair|to repair it:/)
  }
})

test("move and fix: a broken finished card with no closing --- is sent to a by-hand repair only", () => {
  for (const out of unparsedRefusals(unclosedCard("by hand message card", null))) {
    assert.match(out, /to repair it by hand: /)
    assert.doesNotMatch(out, /--at-line|may be repairable|can repair/)
  }
})

test("move and fix: a broken open card keeps the earlier text", () => {
  const id = mintAt("open message card", "dev")
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^title: .*$/m, "title: probe: broken"))
  for (const out of unparsedRefusals(id)) {
    assert.match(out, /only `[^`]*edit` \(guarded line replace\) can repair it/)
    assert.match(out, /to repair it: .*--at-line/)
  }
})

test("message: a lost closing --- with a later --- in the body is sent to a by-hand repair, as the edit gate refuses it", () => {
  for (const out of unparsedRefusals(unclosedCard("later fence message card", null, LATER_FENCE))) {
    assert.match(out, /to repair it by hand: /)
    assert.doesNotMatch(out, /--at-line|may be repairable|can repair/)
  }
})

test("message: the completion gate gives a broken finished child the wording its repair allows", () => {
  const breakTitle = (id) => fs.writeFileSync(locate(id).file, textOf(id).replace(/^title: .*$/m, "title: probe: broken"))
  const dropCloser = (id) => {
    const lines = textOf(id).split("\n")
    lines.splice(lines.indexOf("---", 1), 1)
    fs.writeFileSync(locate(id).file, lines.join("\n"))
  }
  const archive = (id) => {
    breakTitle(id)
    const { file } = locate(id)
    fs.renameSync(file, path.join(DD, "archived", path.basename(file)))
  }
  const maybe = /it may be repairable with edit, otherwise repair the file by hand/
  for (const [damage, expected] of [[breakTitle, maybe], [dropCloser, /to repair it by hand: /], [archive, /to repair it by hand: /]]) {
    const parent = mint("gate parent card")
    const child = finishedCard("gate child card")
    const s = cli(["set", parent, "eht", `[${child}]`])
    assert.equal(s.status, 0, `set eht: ${s.stdout}${s.stderr}`)
    damage(child)
    const r = assertRefused(parent, () => cli(["move", parent, "complete"]))
    const out = `${r.stdout}${r.stderr}`
    assert.match(out, expected)
    if (expected !== maybe) assert.doesNotMatch(out, /--at-line|may be repairable/)
  }
})

test("message: an ambiguous closing line offers edit on an open card and a hand repair on a finished one", () => {
  // The reader closes at ----, the writers at the later exact --- in the body, so the two disagree while the header parses.
  const ambiguate = (id) => fs.writeFileSync(locate(id).file, `${textOf(id).replace("\n---\n", "\n----\n")}\n---\n`)
  const open = mintAt("ambiguous open card", "dev")
  ambiguate(open)
  const a = assertRefused(open, () => cli(["set", open, "eht", "[]"]))
  assert.match(`${a.stdout}${a.stderr}`, /closing line is ambiguous: repair it with `edit` first/)
  const done = finishedCard("ambiguous finished card")
  ambiguate(done)
  const b = assertRefused(done, () => cli(["set", done, "updated", "2021-02-03T04:05:06+0100"]))
  // The header parses, so `edit` judges the finished card as healthy and refuses the fence line: the message must not offer it.
  const at = String(textOf(done).split("\n").indexOf("----") + 1)
  const e = assertRefused(done, () => cli(["edit", done, "--at-line", at, "--expect", "----", "--replace", "---"]))
  assert.match(`${e.stdout}${e.stderr}`, /the card is finished.*edit may only correct a body line/)
  assert.match(`${b.stdout}${b.stderr}`, /closing line is ambiguous: repair the file by hand/)
  // The header parses, so the message must not name `edit` at all.
  assert.doesNotMatch(`${b.stdout}${b.stderr}`, /`edit`/)
})

test("message: a broken archived finished card is told edit cannot repair it (pin, TRDD-IGH43G4R)", () => {
  const id = finishedCard("archived broken finished card")
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^title: .*$/m, "title: probe: broken"))
  const { file } = locate(id)
  fs.renameSync(file, path.join(DD, "archived", path.basename(file)))
  const r = cli(["set", id, "updated", "2021-02-03T04:05:06+0100"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  // The unparsed-card check answers before the header guard here, and it already says the card is archived. This pins that message;
  // the header guard's own archived wording is not reachable through the CLI, so it has no test of its own (TRDD-IGH43G4R).
  assert.match(`${r.stdout}${r.stderr}`, /`edit` cannot repair this header .*or the card is archived/)
  assert.doesNotMatch(`${r.stdout}${r.stderr}`, /may be repairable/)
})

// Issue 62 review (TRDD-XTWFDBEX), findings 1 and 3-7: each test reproduces one hole the review found open.
test("set updated refuses a padded, impossible or empty value on a finished and on an open card (review finding 1)", () => {
  const id = finishedCard("set padded stamp card")
  for (const value of [" 2099-01-01T00:00:00+0100", "2099-01-01T00:00:00+0100 ", " 2021-02-30T00:00:00+0100", ""]) {
    for (const extra of [[], ["--no-bump"]]) assertRefused(id, () => cli(["set", id, "updated", value, ...extra]))
  }
  const open = mintAt("set empty stamp card", "dev")
  const r = assertRefused(open, () => cli(["set", open, "updated", ""]))
  assert.match(`${r.stdout}${r.stderr}`, /updated: "" is not ISO 8601 .*YYYY-MM-DDTHH:MM:SS\+HHMM/)
})

test("edit: a broken finished card keeps its body frozen whatever the spelling of its column line (review finding 3)", () => {
  for (const column of [
    "  column: complete",
    "\"column\": complete\nbroken: [x",
    "column : complete\nbroken: [x",
    "column:\n  complete\nbroken: [x",
    "column: |\n  complete\nbroken: [x",
    "column: !!str complete\nbroken: [x",
    "column: &a complete\nbroken: [x",
    "column:\n\n  # done\n  complete\nbroken: [x",
  ]) {
    assertEditRefused(finishedCardAs("column spelling card", column), "- old", "- new")
  }
})

test("edit: a stray --- above column: of a broken finished card keeps the body frozen", () => {
  const id = brokenHeaderCard("stray fence card")
  fs.writeFileSync(locate(id).file, textOf(id).replace(/^column: /m, "---\ncolumn: "))
  assertEditRefused(id, "- old", "- new")
})

test("a stray --- above column: under a header that still parses keeps a finished card frozen", () => {
  const id = finishedCard("parsed stray fence card")
  addBox(id)
  fs.writeFileSync(locate(id).file, `${textOf(id).replace(/^column: /m, "---\ncolumn: ")}\n## Notes\n\nold\n`)
  assertEditRefused(id, "- old", "- new")
  for (const extra of [[], ["--no-bump"]]) {
    assertRefused(id, () => cli(["append", id, "Notes", "x", ...extra]))
    assertRefused(id, () => cli(["check-box", id, "1", ...extra]))
    assertRefused(id, () => cli(["set", id, "title", "x", ...extra]))
  }
})

test("fix never rewrites the finished column: line a stray --- hides, and lint does not promise it", () => {
  for (const above of ["---\ncolumn: ", "status: dev\n---\ncolumn: "]) {
    const id = finishedCard("stray fence fix card")
    fs.writeFileSync(locate(id).file, textOf(id).replace(/^status:.*\n/m, "").replace(/^column: /m, above))
    const lint = cli(["lint", id])
    // Since the second review of TRDD-BIARK6KN the whole header counts, so lint names the stray line itself.
    assert.match(`${lint.stdout}${lint.stderr}`, /UNPARSEABLE[^]*closed above some of its fields: line \d+ is a --- and line \d+ below it looks like a field/)
    assert.doesNotMatch(`${lint.stdout}${lint.stderr}`, /auto-fix/)
    const before = bytesOf(id)
    const r = cli(["fix", id])
    assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
    assert.deepEqual(bytesOf(id), before, "fix wrote a card it must leave alone")
  }
})
test("lint on a column-less card with a finished column example in the body names the example, not only a stray fence (TRDD-GJDICB30 gap 10)", () => {
  const id = mint("column-less example card")
  fs.writeFileSync(locate(id).file, `${textOf(id).replace(/^column: .*\n/m, "")}\nExample of a finished card:\n\n    column: complete\n`)
  const lint = cli(["lint", id])
  assert.match(`${lint.stdout}${lint.stderr}`, /a stray --- line above it, or an example written in the body/)
  const before = bytesOf(id)
  cli(["fix", id])
  assert.deepEqual(bytesOf(id), before, "fix wrote a card it must leave alone")
})
test("a refused write on a column-less card with a finished column example says the header has no column (TRDD-GJDICB30 gap 7)", () => {
  const id = mint("column-less refusal card")
  fs.writeFileSync(locate(id).file, `${textOf(id).replace(/^column: .*\n/m, "")}\nExample of a finished card:\n\n    column: complete\n`)
  const before = bytesOf(id)
  const r = cli(["set", id, "priority", "1"])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /the header has no column, and a finished `column: complete` line sits elsewhere in the file/)
  assert.doesNotMatch(`${r.stdout}${r.stderr}`, /the card is finished \(column: complete\)/)
  assert.deepEqual(bytesOf(id), before, "the refused set wrote the card")
})
test("a finished card with a damaged opening --- takes no edit, append, check-box or set (review finding 4)", () => {
  for (const above of ["\n", "<<<<<<< HEAD\n", "# note\n", "-- -\n"]) {
    const id = finishedCard("damaged opening card")
    addBox(id)
    fs.writeFileSync(locate(id).file, `${above}${textOf(id)}\n## Notes\n\nold\n`)
    for (const extra of [[], ["--no-bump"]]) {
      const r = assertRefused(id, () => editLine(id, "- old", "- new", ...extra))
      // The same reason with and without --no-bump: the step that stamps updated: used to advise --no-bump here (TRDD-GJDICB30).
      assert.match(`${r.stdout}${r.stderr}`, /line 1 does not open the header \(---\): repair the file by hand/)
      assert.doesNotMatch(`${r.stdout}${r.stderr}`, /Pass --no-bump/)
      assertRefused(id, () => cli(["append", id, "Notes", "x", ...extra]))
      assertRefused(id, () => cli(["check-box", id, "1", ...extra]))
      assertRefused(id, () => cli(["set", id, "title", "x", ...extra]))
    }
  }
})

test("edit advises --no-bump only where that edit is then written (TRDD-GJDICB30)", () => {
  const unclosed = finishedCard("never closed card")
  const lines = textOf(unclosed).split("\n")
  lines.splice(lines.indexOf("---", 1), 1)
  fs.writeFileSync(locate(unclosed).file, `${lines.join("\n")}\n## Notes\n\na note to change\n`)
  for (const extra of [[], ["--no-bump"]]) {
    const r = assertRefused(unclosed, () => editLine(unclosed, "a note to change", "a changed note", ...extra))
    assert.match(`${r.stdout}${r.stderr}`, /the card is finished \(column: complete\) and its header does not parse or is not closed/)
    assert.doesNotMatch(`${r.stdout}${r.stderr}`, /Pass --no-bump/)
  }
  // An archived card has a refusal of its own, whatever is wrong with its header.
  for (const damage of [(text) => `\n${text}`, (text) => text.replace("\n---\n", "\n")]) {
    const archived = finishedCard("archived damaged card")
    const { file } = locate(archived)
    fs.writeFileSync(file, `${damage(textOf(archived))}\n## Notes\n\na note to change\n`)
    fs.renameSync(file, path.join(DD, "archived", path.basename(file)))
    for (const extra of [[], ["--no-bump"]]) {
      const r = assertRefused(archived, () => editLine(archived, "a note to change", "a changed note", ...extra))
      assert.match(`${r.stdout}${r.stderr}`, /archived cards are immutable/)
      assert.doesNotMatch(`${r.stdout}${r.stderr}`, /Pass --no-bump/)
    }
  }
  const open = finishedCard("open damaged card")
  fs.writeFileSync(locate(open).file, `\n${textOf(open).replace("column: complete", "column: todo")}\n## Notes\n\na note to change\n`)
  assert.match(assertRefused(open, () => editLine(open, "a note to change", "a changed note")).stderr, /Pass --no-bump for a raw edit/)
  const r = editLine(open, "a note to change", "a changed note", "--no-bump")
  assert.equal(r.status, 0, r.stderr)
  assert.match(textOf(open), /^a changed note$/m)
})

test("edit: one batch may not repair a broken finished header and rewrite another header line (review finding 5)", () => {
  const id = brokenHeaderCard("batch repair card")
  const lines = textOf(id).split("\n")
  const triple = (from, to) => ["--at-line", String(lines.indexOf(from) + 1), "--expect", from, "--replace", to]
  for (const extra of [[], ["--no-bump"]]) {
    assertRefused(id, () => cli(["edit", id, ...triple("title: probe: broken", "title: probe repaired"), ...triple("task-type: feature", "task-type: bugfix"), ...extra]))
  }
})

test("edit: a false state claim on a CRLF finished card can be corrected (review finding 6)", () => {
  for (const extra of [[], ["--no-bump"]]) {
    const id = finishedCard("crlf correction card")
    fs.writeFileSync(locate(id).file, textOf(id).replace(/\n/g, "\r\n"))
    const line = textOf(id).split("\r\n").indexOf("**Status:** Not started") + 1
    const r = cli(["edit", id, "--at-line", String(line), "--expect", "**Status:** Not started", "--replace", "**Status:** Complete", ...extra])
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
    assert.match(textOf(id), /^\*\*Status:\*\* Complete\r?$/m)
  }
})

test("append: a task box under the Approval log of a finished card is refused (review finding 7)", () => {
  const id = finishedCard("append task box card")
  for (const text of ["- [ ] unfinished work", "* [x] done", "1. [ ] step", "2) [X] step"]) {
    const r = assertRefused(id, () => cli(["append", id, "Approval log", text]))
    assert.match(`${r.stdout}${r.stderr}`, /a task box/)
  }
})

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: the built CLIs cannot run, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "frozen-card-writes-"))
  DD = path.join(T, "proj", "design")
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask the real failure.
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
})
