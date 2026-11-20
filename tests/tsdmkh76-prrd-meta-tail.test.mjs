import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import { buildSync } from "esbuild"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

// WHY every test carries it: node --test has no default timeout, so a regression that loops without
// bound would hang with no named culprit. The bound turns a hang into a named red; it does not stop the process.
const TIMEOUT = 10_000

// This test pins the TRDD-TSDMKH76 transition: a deliberate change to the metadata grammar must update OLD_* or retire this test.
// The pre-fix pattern, copied verbatim from `git show HEAD:src/lib/pillar/kinds.ts` (KEY, VALUE, ENTRY and TAIL lines).
const OLD_KEY = "[a-z][a-z0-9-]*"
const OLD_VALUE = "[^\\s,{}]+"
const OLD_ENTRY = `${OLD_KEY}:${OLD_VALUE}`
const OLD_TAIL_RE = new RegExp(`[ \\t]+\\{(${OLD_ENTRY}(?:, *${OLD_ENTRY})*)\\}\\s*$`)

// The same replacer as stripMeta in src/lib/pillar/prrd-meta.ts.
const stripTail = (tail) => (tail.endsWith("\r") ? "\r" : "")

// Bundles the REAL kinds.ts, so the tested pattern is the one prrdgrep runs, not a copy of it.
async function loadNewTailRe() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tsdmkh76-"))
  try {
    const out = path.join(dir, "kinds.mjs")
    buildSync({
      entryPoints: [path.join(root, "src/lib/pillar/kinds.ts")],
      outfile: out, tsconfig: path.join(root, "tsconfig.json"),
      bundle: true, format: "esm", platform: "node", target: "node22", logLevel: "silent",
    })
    const { PRRD_META_TAIL_RE } = await import(pathToFileURL(out).href)
    return PRRD_META_TAIL_RE
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const NEW_TAIL_RE = await loadNewTailRe()

const ADVERSARIAL = [
  "one  two   three  {status:open}",          // several blank runs before a valid block
  "a   b  {x}",                                 // a blank run before a malformed `{x}`
  "a   b {a:b",                                 // a blank run before an unclosed `{a:b`
  "a   b {a:b,}",                               // a blank run before a trailing-comma block
  "text {a:b}\r",                               // CRLF line ending
  "text  {a:b}\r",                              // CRLF line ending after a blank run
  "text\t{a:b}",                                // a tab before the block
  "text \t \t{a:b}",                            // mixed tabs and spaces before the block
  "text {a:b}   ",                              // trailing blanks after the closing brace
  "text {a:b}\t\r",                             // trailing tab and CR after the closing brace
  "",                                           // empty line
  "     ",                                      // a line of only blanks
  "a \t\t\t  ",                                 // a mixed blank run with no brace
  "text {a:b, c:d}",                            // comma-and-space separated entries
  "text  {a:b, c:d}\r",                         // separated entries, CRLF, blank run
  "a {a:b}  {c:d}",                             // two blocks on one line
  "  {a:b}",                                    // a blank run at the start of the line
  "x          {a:b}  x",                        // a long blank run and text after the block
]

// Equivalence over every PRRD line and the adversarial lines: same index, same group 1, same replace output.
test("old and new tail patterns agree on every PRRD line and adversarial line", { timeout: TIMEOUT }, () => {
  const prrd = fs.readFileSync(path.join(root, "design/requirements/PRRD.md"), "utf8").split("\n")
  let matched = 0
  for (const line of [...prrd, ...ADVERSARIAL]) {
    const oldMatch = OLD_TAIL_RE.exec(line)
    const newMatch = NEW_TAIL_RE.exec(line)
    if (oldMatch) matched += 1
    assert.equal(newMatch ? newMatch.index : null, oldMatch ? oldMatch.index : null, `index differs on ${JSON.stringify(line)}`)
    assert.equal(newMatch ? newMatch[1] : undefined, oldMatch ? oldMatch[1] : undefined, `group 1 differs on ${JSON.stringify(line)}`)
    assert.equal(line.replace(NEW_TAIL_RE, stripTail), line.replace(OLD_TAIL_RE, stripTail), `replace output differs on ${JSON.stringify(line)}`)
  }
  // Guards against a vacuous pass: the lines must include real matches for the comparison to mean anything.
  assert.ok(matched >= 10, `only ${matched} lines matched the old pattern`)
})

// A line of 100,000 blanks with no brace is read in under 1000 ms (the old pattern took 15.6 s).
test("a line of 100,000 blanks with no brace is read in under 1000 ms", { timeout: TIMEOUT }, () => {
  const line = " ".repeat(100_000)
  const start = performance.now()
  const match = NEW_TAIL_RE.exec(line)
  const elapsed = performance.now() - start
  assert.equal(match, null)
  assert.ok(elapsed < 1000, `took ${elapsed.toFixed(0)} ms`)
})
