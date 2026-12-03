// TRDD-OP7BRSR5 / GitHub #26: the `new` usage lines must never claim `--authority` takes an agent id.
// `--authority` and `--min-approval` read the ROLE ladder of AUTHORITY_RANK (src/lib/trdd-vocabulary.ts); only
// `--author` and `--assignee` take an identity. The usage text is ASSERTED against the real ladder so a role
// added there without the help (or the reverse) turns this test red.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import { buildSync } from "esbuild"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

async function load(entry) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "authority-help-"))
  try {
    const out = path.join(dir, "entry.mjs")
    buildSync({
      entryPoints: [path.join(root, entry)],
      outfile: out, tsconfig: path.join(root, "tsconfig.json"),
      bundle: true, format: "esm", platform: "node", target: "node22", logLevel: "silent",
    })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test("the new usage text names --authority and --min-approval as ROLE, never W", async () => {
  const { AUTHORITY_RANK } = await load("src/lib/trdd-vocabulary.ts")
  const src = fs.readFileSync(path.join(root, "src", "scripts", "trddgrep.mjs"), "utf8")
  // TRDD-L75NW63W/JSK5QWMV: the entry starts with the running launcher, so the line is matched by its verb, not by an
  // exact prefix; everything after 'new ' is the usage text this test checks.
  const usage = /^\s*\['new', `[^`]*? new (.*?)`\],/m.exec(src)
  assert.ok(usage, "the MUTATING_VERB_USAGE entry for new must exist")
  assert.match(usage[1], /--authority ROLE/, "the usage line must say --authority ROLE")
  assert.match(usage[1], /--min-approval ROLE/, "the usage line must say --min-approval ROLE")
  assert.doesNotMatch(usage[1], /--authority W\b/, "the usage line must not claim --authority takes an identity")
  // The help block lists every role the ladder accepts, so an added role cannot go undocumented.
  const help = /--authority defaults to none[^\n]*\n[^\n]*\n/.exec(src)
  assert.ok(help, "the --authority help paragraph must exist")
  for (const role of Object.keys(AUTHORITY_RANK)) assert.ok(help[0].includes(role), `the help does not list the role ${role}`)
})
