// TRDD-7UVVT1Q8 round 2 (S1, S2): one rule for a language-fenced document (---js and kin) in prrdgrep and specgrep.
// S1: list and search serve every READABLE record, name each refused file on stderr, and exit 3 (S14: PARTIAL ANSWER, was 2) whenever ANY file was
// refused — a partial answer never exits 0. S2: every write verb (edit, add) refuses to touch a fenced document or to
// create one, exit 2, bytes unchanged. Runs the BUILT CLIs (bin/lib/*.mjs) under a fake HOME and a mktemp corpus.
// A PRRD corpus holds ONE document (PRRD.md), so the partial-answer case is realizable only for specgrep.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
const REFUSAL = "frontmatter fence names a language (js)"
const PRRD_BODY = "\n# Project Requirements & Rules\n\n## 🥇 GOLDEN — set by the USER (immutable to any agent)\n\n- **G1.1** — golden one\n\n## 🥈 SILVER — MANAGER-mutable\n\n- **S2.1** — silver two\n"
let T, DD

function run(tool, args) {
  const r = spawnSync(NODE, [path.join(ROOT, "bin", "lib", `${tool}.mjs`), "--design-dir", DD, ...args], { encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  assert.equal(r.error, undefined, `spawn failed: ${r.error}`)
  return r
}
const put = (rel, text) => { const f = path.join(DD, ...rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f }

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "pillar-fence-refusal-"))
  DD = path.join(T, "proj", "design")
  put(["specs", "good.md"], "---\nspec: good\n---\n\n# Good spec\n\n`AB-CD-02` **two** — second clause\n")
  put(["specs", "bad.md"], "---js\n{ \"spec\": \"bad\" }\n---\n\n# Bad spec\n\n`AB-CD-01` **one** — first clause\n")
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test("specgrep list and search serve the readable records, name the refused file on stderr, and exit 3 (S14)", () => {
  for (const args of [[], ["--porcelain"], ["clause"], ["clause", "--porcelain"]]) {
    const what = `specgrep ${args.join(" ")}`
    const r = run("specgrep", args)
    assert.equal(r.status, 3, `${what}: a partial answer must exit 3\n${r.stdout}${r.stderr}`)
    assert.match(r.stdout, /AB-CD-02/, `${what}: the readable record is not served\n${r.stdout}`)
    assert.doesNotMatch(r.stdout, /AB-CD-01/, `${what}: a record of the refused file reached stdout\n${r.stdout}`)
    assert.ok(r.stderr.includes(REFUSAL) && r.stderr.includes("bad.md"), `${what}: stderr does not name the refused file\n${r.stderr}`)
    assert.doesNotMatch(r.stderr, /good\.md/, `${what}: the readable file was named as refused\n${r.stderr}`)
  }
  // The porcelain rows are exactly the readable records, nothing cut from the refused file.
  const rows = run("specgrep", ["--porcelain"]).stdout.trim().split("\n")
  assert.deepEqual(rows.map((l) => l.split("\t")[1]), ["AB-CD-02"], rows.join("\n"))
})

test("specgrep: the refusal outranks exit 1 — a search with no hits, or a corpus whose only document is refused, exits 3 (S14)", () => {
  const miss = run("specgrep", ["zzz-no-such-text"])
  assert.equal(miss.status, 3, miss.stdout + miss.stderr)
  assert.equal(miss.stdout, "")
  assert.ok(miss.stderr.includes(REFUSAL), miss.stderr)
  fs.rmSync(path.join(DD, "specs", "good.md"))
  const only = run("specgrep", [])
  assert.equal(only.status, 3, only.stdout + only.stderr)
  assert.equal(only.stdout, "")
  assert.ok(only.stderr.includes(REFUSAL) && only.stderr.includes("bad.md"), only.stderr)
})

test("specgrep with no refused file still exits 0 on a hit and 1 on a miss (control)", () => {
  fs.rmSync(path.join(DD, "specs", "bad.md"))
  assert.equal(run("specgrep", ["clause"]).status, 0)
  assert.equal(run("specgrep", ["zzz-no-such-text"]).status, 1)
  assert.equal(run("specgrep", []).status, 0)
})

test("prrdgrep add refuses a language-fenced PRRD: exit 2, stderr names it, bytes unchanged; the same add lands on a bare --- PRRD", () => {
  const prrd = put(["requirements", "PRRD.md"], `---js\n{ "prrd-version": "0.1" }\n---\n${PRRD_BODY}`)
  const before = fs.readFileSync(prrd)
  for (const args of [["add", "silver", "a new rule"], ["add", "golden", "a new rule", "--user"]]) {
    const r = run("prrdgrep", args)
    assert.equal(r.status, 2, `prrdgrep ${args.join(" ")}\n${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes(REFUSAL) && r.stderr.includes("PRRD.md"), r.stderr)
    assert.ok(fs.readFileSync(prrd).equals(before), `prrdgrep ${args.join(" ")} changed PRRD.md`)
  }
  // TRDD-4ITW1FQL: a PRRD write refuses a document without prrd-version and updated:, so the bare --- PRRD carries both.
  fs.writeFileSync(prrd, `---\nprrd-version: "0.1"\nupdated: 2026-11-04T10:00:00+0100\n---\n${PRRD_BODY}`)
  const ok = run("prrdgrep", ["add", "silver", "a new rule"])
  assert.equal(ok.status, 0, ok.stdout + ok.stderr)
  // The new rule ends with the stamped block (TRDD-4JWNJQEE increment D, D5): created and updated in the ISO shape, equal (the backreference).
  assert.match(fs.readFileSync(prrd, "utf8"), /^- \*\*S3\.1\*\* — a new rule \{created:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}), updated:\1\}$/m)
})

test("edit cannot CREATE a language fence: prrdgrep and specgrep edit turning line 1 into ---js are BLOCKED, bytes unchanged", () => {
  const prrd = put(["requirements", "PRRD.md"], `---\nprrd-version: "0.1"\nupdated: 2026-11-04T10:00:00+0100\n---\n${PRRD_BODY}`)
  fs.rmSync(path.join(DD, "specs", "bad.md"))
  for (const [tool, file, id] of [["prrdgrep", prrd, "S2.1"], ["specgrep", path.join(DD, "specs", "good.md"), "AB-CD-02"]]) {
    const before = fs.readFileSync(file)
    const r = run(tool, ["edit", id, "--at-line", "1", "--expect", "---", "--replace", "---js"])
    assert.equal(r.status, 2, `${tool} edit\n${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes("BLOCKED") && r.stderr.includes(REFUSAL) && r.stderr.includes(path.basename(file)), r.stderr)
    assert.ok(fs.readFileSync(file).equals(before), `${tool} edit changed ${file}`)
  }
})

// S14: prrdgrep follows the same rule. A PRRD corpus holds ONE document, so a fenced PRRD is the every-document-refused
// case: list and search exit 3 with EMPTY stdout, stderr naming PRRD.md.
test("prrdgrep list and search on a language-fenced PRRD: empty stdout, stderr names it, exit 3 (S14)", () => {
  put(["requirements", "PRRD.md"], `---js\n{ "prrd-version": "0.1" }\n---\n${PRRD_BODY}`)
  for (const args of [[], ["--porcelain"], ["golden"], ["golden", "--porcelain"]]) {
    const r = run("prrdgrep", args)
    assert.equal(r.status, 3, `prrdgrep ${args.join(" ")}\n${r.stdout}${r.stderr}`)
    assert.equal(r.stdout, "", `prrdgrep ${args.join(" ")} printed to stdout`)
    assert.ok(r.stderr.includes(REFUSAL) && r.stderr.includes("PRRD.md"), r.stderr)
  }
})

// S13 (CLI): add on a fenced PRRD with NO tier heading, the path where add creates the heading itself. MEASURED: this
// test passes with the fenceGated disk read neutered, because add then appends at END of file (index = lines.length)
// and the aligned prevLines[0] is still the real ---js line. The disk read itself is pinned by the direct test below.
test("prrdgrep add on a language-fenced PRRD with no tier heading is BLOCKED, exit 2, bytes unchanged (S13)", () => {
  const prrd = put(["requirements", "PRRD.md"], `---js\n{ "prrd-version": "0.1" }\n---\n\n# Project Requirements & Rules\n`)
  const before = fs.readFileSync(prrd)
  for (const args of [["add", "silver", "a new rule"], ["add", "golden", "a new rule", "--user"]]) {
    const r = run("prrdgrep", args)
    assert.equal(r.status, 2, `prrdgrep ${args.join(" ")}\n${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes("BLOCKED") && r.stderr.includes(REFUSAL) && r.stderr.includes("PRRD.md"), r.stderr)
    assert.ok(fs.readFileSync(prrd).equals(before), `prrdgrep ${args.join(" ")} changed PRRD.md`)
  }
})

// S13 (direct): fenceGated reads line 1 from DISK, independent of the views the caller hands it. Called with the
// index-0 insertion views add would build (prevLines[0] the blank aligned slot, nextLines[0] the inserted rule) over a
// fenced file on disk, it must refuse; with the disk read neutered it would pass the write through. cli.ts is bundled
// with scripts/build.mjs settings, as tests/edit-expect-flags.test.mjs does.
test("fenceGated refuses a language-fenced file on disk even when both line views it is handed are clean (S13)", async () => {
  const { buildSync } = await import("esbuild")
  const { pathToFileURL } = await import("node:url")
  const out = path.join(T, "pillar-cli.mjs")
  buildSync({
    stdin: { contents: "export { fenceGated } from \"./cli\"\nexport { GuardedEditError } from \"./edit-guard\"\n", resolveDir: path.join(ROOT, "src", "lib", "pillar"), loader: "ts" },
    outfile: out, tsconfig: path.join(ROOT, "tsconfig.json"),
    bundle: true, format: "esm", platform: "node", target: "node22", external: ["better-sqlite3"], logLevel: "silent",
    banner: { js: "import{createRequire as __cr}from\"module\";const require=__cr(import.meta.url);" },
  })
  const { fenceGated, GuardedEditError } = await import(pathToFileURL(out).href)
  const views = { prevLines: ["", "## SILVER"], nextLines: ["- **S1.1** — x", "## SILVER"], changedLines: [1] }
  const fenced = put(["requirements", "PRRD.md"], "---js\n{ \"prrd-version\": \"0.1\" }\n---\n")
  let checked = 0
  assert.throws(() => fenceGated(fenced, () => { checked++ })(views), (e) => e instanceof GuardedEditError && e.message.includes(REFUSAL))
  assert.equal(checked, 0, "the grammar gate ran on a fenced file")
  // Control: the same views over a bare --- file pass through to the wrapped check; a missing file reads as no line 1.
  fs.writeFileSync(fenced, "---\nprrd-version: \"0.1\"\n---\n")
  fenceGated(fenced, () => { checked++ })(views)
  fenceGated(path.join(T, "absent.md"), () => { checked++ })(views)
  assert.equal(checked, 2)
})

// S14 + S16: the exit-code lines of all three tools name 3; prrdgrep and specgrep say a fenced file is fixed by hand.
test("help: trddgrep, prrdgrep and specgrep document exit 3; prrdgrep and specgrep say a fenced file is fixed by hand", () => {
  for (const tool of ["trddgrep", "prrdgrep", "specgrep"]) {
    const r = run(tool, ["help"])
    assert.equal(r.status, 0, `${tool} help\n${r.stdout}${r.stderr}`)
    assert.match(r.stdout, /3 partial answer/, `${tool} help does not document exit 3`)
    if (tool !== "trddgrep") assert.match(r.stdout, /can only be fixed BY HAND/, `${tool} help does not say a fenced file is fixed by hand`)
  }
})
