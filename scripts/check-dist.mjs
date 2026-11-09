// WHY this check exists (TRDD-RXMJ89G6): npm test builds dist/ IN PLACE before it runs a single test, so a
// freshness check written AS a test can never fail — the rebuild that runs first makes the stale bundles match
// again, and that is exactly how a stale bundle once shipped past four commits. A comparison that lives inside
// the test run is therefore decorative. This script must run BEFORE scripts/build.mjs, which is why package.json
// puts check-dist first in the test script and gives it its own check:dist entry.
//
// WHY there is no checked-in hash baseline: esbuild output bytes legitimately move on an esbuild upgrade or a
// plugin upgrade (the helper preamble, the __toESM shim), so a stored hash would go red on a version bump and
// get "fixed" by rebuilding and recommitting it — a ritual that silences the check instead of proving anything.
// A live rebuild compares what src/ produces NOW against what dist/ holds, so it cannot drift that way: the only
// way to make it pass is for dist/ to actually be the build of src/.
import { build } from "esbuild"
import { readFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { basename, join } from "node:path"
import { buildOptions, root, tools } from "./build-options.mjs"

// Mirrors scripts/build.mjs: a plugin.json without a version makes __PLUGIN_VERSION__ undefined, and all three
// bundles would then mismatch for the wrong reason — a missing version is its own failure, reported as one.
const pluginVersion = JSON.parse(readFileSync(join(root, ".claude-plugin/plugin.json"), "utf8")).version
if (typeof pluginVersion !== "string" || pluginVersion === "") {
  console.error("check-dist: .claude-plugin/plugin.json has no version string")
  process.exit(1)
}

// write:false keeps the esbuild output in memory, so this script never touches dist/ — it reports, it cannot repair.
const result = await build(buildOptions({ version: pluginVersion, write: false }))
if (result.warnings.length || result.errors.length) {
  console.error(`check-dist: ${result.warnings.length} warning(s), ${result.errors.length} error(s)`)
  process.exit(1)
}

const fresh = new Map()
for (const outputFile of result.outputFiles ?? []) {
  fresh.set(basename(outputFile.path), Buffer.from(outputFile.contents))
}

// Guard the guard: an empty or partial output set would make every comparison below vacuously pass, and a build
// that silently produces nothing is exactly the state this check must not bless.
const expected = tools.map((tool) => `${tool}.mjs`).sort()
const produced = [...fresh.keys()].sort()
if (produced.length !== expected.length || produced.some((name, i) => name !== expected[i])) {
  console.error(`check-dist: a fresh build of src produced ${JSON.stringify(produced)}, expected ${JSON.stringify(expected)}`)
  process.exit(1)
}

const sha12 = (bytes) => createHash("sha256").update(bytes).digest("hex").slice(0, 12)
let stale = false
let total = 0
for (const name of expected) {
  const freshBytes = fresh.get(name)
  let distBytes
  try {
    distBytes = readFileSync(join(root, "dist", name))
  } catch {
    stale = true
    console.error(`check-dist: ${name} is missing from dist/ (a fresh build of src produces it)`)
    continue
  }
  total += distBytes.length
  if (Buffer.compare(distBytes, freshBytes) !== 0) {
    stale = true
    console.error(
      `check-dist: ${name} differs from a fresh build of src (${distBytes.length} vs ${freshBytes.length} bytes, ` +
        `sha256 ${sha12(distBytes)} vs ${sha12(freshBytes)})`,
    )
  }
}

if (stale) {
  console.error("dist/ is stale: run npm run build, then commit dist/")
  process.exit(1)
}
console.log(`dist/ is up to date (${expected.length} bundles, ${total} bytes)`)
