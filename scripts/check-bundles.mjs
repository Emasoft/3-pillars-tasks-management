// WHY this check exists (TRDD-RXMJ89G6): npm test builds bin/lib/ IN PLACE before it runs a single test, so a
// freshness check that reads bin/lib/ AFTER that build can never fail — the rebuild makes the stale bundles match
// again, and that is exactly how a stale bundle once shipped past four commits. A test-shaped check is not
// impossible in principle: a snapshot taken BEFORE the build and compared after it would fail correctly. It still
// cannot live inside `node --test`, because the snapshot must be captured before scripts/build.mjs runs and
// `node --test` starts after it in the npm script — so the snapshot itself is necessarily a separate step, and
// this script is that step. (A DIRECT `node --test` run skips scripts/build.mjs entirely, so the snapshot COULD live inside
// the test run there — but the guard is wanted on that path too, for a stronger reason: the bundles it would compare were
// produced by nobody in that run.) package.json calls it ahead of the build in the "test" script — as `"$N" scripts/check-bundles.mjs`,
// not `npm run check:bundles`: a nested npm invocation re-runs find-node.sh and can pick a DIFFERENT Node than the
// $N this script already has, and it would also add an npm-on-PATH requirement to a suite that needs only bash
// and node. The standalone check:bundles entry stays so it can be run on its own, and it DOES pick its own Node too — accepted,
// because a wrapper that runs the wrong Node still fails LOUDLY (pick_node || exit 1), whereas a version VALUE that
// differed between build and check would fail SILENTLY by going red on bin/lib/. That distinction, not drift risk, is why
// the version read is shared and the three-token wrapper is not.
//
// PROVEN 2026-11-09: pluginVersion()'s throw reaches BOTH callers. Setting .version to "" in plugin.json and running
// each script gave exit 1 with its OWN prefix — "check-dist: .claude-plugin/plugin.json has no version string" (the name and prefix of this script before TRDD-P0F9IGRW renamed it check-bundles) and
// "build: .claude-plugin/plugin.json has no version string" — and the file was then restored. No test pins this: the
// proof was a manual run, so it is measured rather than regression-guarded, and an empty version is still not a state
// any run should be trusted to reproduce unasked.
//
// WHY there is no checked-in hash baseline: esbuild output bytes legitimately move on an esbuild upgrade or a
// plugin upgrade (the helper preamble, the __toESM shim), so a stored hash would go red on a version bump and
// get "fixed" by rebuilding and recommitting it — a ritual that silences the check instead of proving anything.
// A live rebuild compares what src/ produces NOW against what bin/lib/ holds, so it cannot drift that way: the only
// way to make it pass is for bin/lib/ to actually be the build of src/.
import { readFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { basename, join } from "node:path"
import { buildOptions, bundleDir, bundleRel, library, libraryBuildOptions, loadEsbuild, pluginVersion, tools } from "./build-options.mjs"

// esbuild from the same build root the build uses (loadEsbuild in build-options.mjs, TRDD-P0F9IGRW).
const { build } = loadEsbuild()

// The version comes from the SAME reader the build uses (pluginVersion in build-options.mjs): a copy here could
// define a different __PLUGIN_VERSION__, and the comparison below would then red on bin/lib/ for a drift that lives
// between the two scripts. A missing version is its own failure, reported as one.
let version
try {
  version = pluginVersion()
} catch (err) {
  console.error(`check-bundles: ${err.message}`)
  process.exit(1)
}

// write:false keeps the esbuild output in memory, so this script never touches bin/lib/ — it reports, it cannot repair.
// The library bundle (TRDD-N5LFRS19 step 2) is a second build call over the same options, as in scripts/build.mjs
// (why a second call: libraryBuildOptions in build-options.mjs).
const results = [
  await build(buildOptions({ version, write: false })),
  await build(libraryBuildOptions({ version, write: false })),
]
for (const result of results) {
  if (result.warnings.length || result.errors.length) {
    console.error(`check-bundles: ${result.warnings.length} warning(s), ${result.errors.length} error(s)`)
    process.exit(1)
  }
}

const fresh = new Map()
for (const result of results) {
  for (const outputFile of result.outputFiles ?? []) {
    fresh.set(basename(outputFile.path), Buffer.from(outputFile.contents))
  }
}

// Guard the guard: an empty or partial output set would make every comparison below vacuously pass, and a build
// that silently produces nothing is exactly the state this check must not bless.
const expected = [...tools, library].map((tool) => `${tool}.mjs`).sort()
const produced = [...fresh.keys()].sort()
if (produced.length !== expected.length || produced.some((name, i) => name !== expected[i])) {
  console.error(`check-bundles: a fresh build of src produced ${JSON.stringify(produced)}, expected ${JSON.stringify(expected)}`)
  process.exit(1)
}

const sha12 = (bytes) => createHash("sha256").update(bytes).digest("hex").slice(0, 12)
let stale = false
let unreadable = false
let total = 0
for (const name of expected) {
  const freshBytes = fresh.get(name)
  let trackedBytes
  try {
    trackedBytes = readFileSync(join(bundleDir, name))
  } catch (err) {
    // Only ENOENT means the bundle is genuinely absent. EACCES, EISDIR and ELOOP are not "missing", and the
    // rebuild named below cannot fix any of them — so they set their own flag and get no remediation line.
    if (err?.code === "ENOENT") {
      stale = true
      console.error(`check-bundles: ${name} is missing from ${bundleRel}/ (a fresh build of src produces it)`)
    } else {
      unreadable = true
      console.error(`check-bundles: ${name} cannot be read from ${bundleRel}/ (${err?.code ?? err})`)
    }
    continue
  }
  total += trackedBytes.length
  if (Buffer.compare(trackedBytes, freshBytes) !== 0) {
    stale = true
    console.error(
      `check-bundles: ${name} differs from a fresh build of src (${trackedBytes.length} vs ${freshBytes.length} bytes, ` +
        `sha256 ${sha12(trackedBytes)} vs ${sha12(freshBytes)})`,
    )
  }
}

// Staleness is the ONLY thing a rebuild fixes: a directory or a permission problem in bin/lib/ is not, and naming
// `npm run build` there would send the reader after a cause that cannot be it.
if (stale) {
  console.error(`${bundleRel}/ is stale: run npm run build, then commit ${bundleRel}/`)
}
if (stale || unreadable) {
  process.exit(1)
}
console.log(`${bundleRel}/ is up to date (${expected.length} bundles, ${total} bytes)`)
