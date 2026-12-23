import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import { buildSync } from "esbuild"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8")
const TABLE = JSON.parse(read("src/lib/column-transitions.json"))
const COLUMNS = [
  ...TABLE.order.filter((column) => column !== "planned"),
  ...TABLE.after_complete.publish,
  ...TABLE.after_complete.deploy,
]

/** Bundles one TypeScript entry into a temporary folder, imports it, and removes the folder. */
async function load(entry) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "column-transitions-"))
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

test("the only json fence under the Transitioning heading equals column-transitions.json", () => {
  const lines = read("rules/references/trdd-design-tasks-full.md").split("\n")
  const start = lines.indexOf("### Transitioning a TRDD between columns")
  assert.notEqual(start, -1)
  let end = lines.length
  for (let i = start + 1; i < lines.length; i++) {
    if (/^#{1,3} /.test(lines[i])) { end = i; break }
  }
  const fences = []
  for (let i = start + 1; i < end; i++) {
    if (lines[i] === "```json") {
      let j = i + 1
      while (j < end && lines[j] !== "```") j++
      fences.push(lines.slice(i + 1, j).join("\n"))
      i = j
    }
  }
  assert.equal(fences.length, 1)
  assert.deepEqual(JSON.parse(fences[0]), TABLE)
})

test("DEFAULT_STATUSES without blocked, failed and superseded equals the order without planned, then the publish and deploy tails", async () => {
  const { DEFAULT_STATUSES } = await load("src/types/task.ts")
  const board = DEFAULT_STATUSES.filter((status) => !["blocked", "failed", "superseded"].includes(status))
  assert.deepEqual(board, COLUMNS)
})

test("the arrow chain in rules/universal-kanban.md lists the same columns", () => {
  const lines = read("rules/universal-kanban.md").split("\n")
  const start = lines.findIndex((line) => line.includes("backburner → approval → design"))
  assert.notEqual(start, -1)
  const chain = []
  for (let i = start; i < lines.length && !lines[i].startsWith("```"); i++) chain.push(lines[i])
  const columns = chain.join("\n").split(/→|\s+/).filter((item) => item !== "")
  assert.deepEqual(columns, COLUMNS)
})

test("optional, from_any, return_to, missing_record and aliases equal their literals", () => {
  assert.deepEqual(TABLE.optional, {
    planned: true,
    backburner: { field: "approved", equals: "true" },
    approval: { field: "approved", equals: "true" },
    design_human_review: { field: "min-approval-requirement", equals: "none" },
    human_review: { field: "review-requirements", lacks: "human-review" },
    live_auditing: true,
  })
  assert.deepEqual(TABLE.from_any, ["blocked", "failed", "superseded", "cancelled"])
  assert.deepEqual(TABLE.return_to, { blocked: "pre-block-column", failed: "pre-fail-column" })
  assert.equal(TABLE.missing_record, "backburner")
  assert.deepEqual(TABLE.aliases, { completed: "complete" })
})

test("no rules file carries the backburner to todo row", () => {
  for (const dir of ["rules", "rules/references"]) {
    for (const name of fs.readdirSync(path.join(root, dir))) {
      const file = path.join(root, dir, name)
      if (!name.endsWith(".md") || !fs.statSync(file).isFile()) continue
      assert.equal(fs.readFileSync(file, "utf8").includes("backburner → todo"), false, `${dir}/${name}`)
    }
  }
})
