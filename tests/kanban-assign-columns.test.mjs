// TRDD-8JXC8AJL step 1: the kanban-assign mod's DEFAULT_TABLE (hooks/kanban-assign/logic.ts) must have one row per
// value of VALID_COLUMNS (src/lib/trdd-vocabulary.ts), and no other row.
// WHY a node test and not the mod's kit test: a hooks module cannot import from src/, and a kit test that imports src/
// pulls src/ into the hooks type-check, which fails on it (measured 2026-11-19: 34 errors, all in src/ files). Here
// both real files are bundled with esbuild when the test runs (the pattern of atomic-write-sync-contract.test.mjs), so
// a column added to src/types/task.ts or to BRACKET_COLUMNS and not to DEFAULT_TABLE turns this test red.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import { buildSync } from "esbuild"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

/** Bundles one TypeScript entry into a temporary folder, imports it, and removes the folder. */
async function load(entry) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kanban-assign-columns-"))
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

test("DEFAULT_TABLE has a row for every VALID_COLUMNS value, in that order, and no other row", async () => {
  const { VALID_COLUMNS } = await load("src/lib/trdd-vocabulary.ts")
  const { DEFAULT_TABLE } = await load("hooks/kanban-assign/logic.ts")
  assert.ok(VALID_COLUMNS.length > 0, "VALID_COLUMNS is empty")
  assert.deepEqual(Object.keys(DEFAULT_TABLE), [...VALID_COLUMNS])
})
