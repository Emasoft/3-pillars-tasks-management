// Bundles each pillar CLI, and the card-graph library, into one self-contained ESM file each under bin/lib/.
// Why the banner: bundled CJS deps (gray-matter) call require("fs"); in an ESM
// bundle esbuild's require shim throws "Dynamic require of fs is not supported"
// unless a real require is in scope (proven in the Step 3 relocatability run).
// Why better-sqlite3 is external: it is a native addon, installed per node ABI
// into ${CLAUDE_PLUGIN_DATA} by the deps function of the plugin-setup mod (hooks/plugin-setup).
//
// WHY the options live in build-options.mjs (TRDD-TJ5EON8O): tests/bundle-no-aimaestro-stack.test.mjs
// asserts on the esbuild INPUT GRAPH. A hand-copied option set in that test would drift the first time
// this build gains a `define`, an `external` or code splitting, and the guard would then measure a
// bundle nobody ships — green and decorative. Both read the same object.
import { buildOptions, bundleRel, library, libraryBuildOptions, loadEsbuild, pluginVersion, tools } from './build-options.mjs'

// esbuild comes from the build root (buildRoot in build-options.mjs): the repo's node_modules in a dev checkout, the
// build-deps folder of scripts/build_tools.py otherwise (TRDD-P0F9IGRW).
const { build } = loadEsbuild()

// WHY embed the version (TRDD-E5TV4T47): `<tool> --version` is a frozen contract the janitor checks on an explicit
// path, and an installed bundle must answer it with no plugin.json lookup at run time. A plugin.json without a
// version string fails the build rather than shipping a bundle that prints "undefined".
// The read is shared with scripts/check-bundles.mjs (pluginVersion in build-options.mjs), so the two cannot
// disagree about __PLUGIN_VERSION__ and turn a drift between them into a red over bin/lib/.
let version
try {
  version = pluginVersion()
} catch (err) {
  console.error(`build: ${err.message}`)
  process.exit(1)
}

// The library bundle is a second build call, not a fourth entry in `tools` (why: libraryBuildOptions in build-options.mjs).
const results = [
  await build(buildOptions({ version })),
  await build(libraryBuildOptions({ version })),
]
for (const result of results) {
  if (result.warnings.length || result.errors.length) {
    console.error(`build: ${result.warnings.length} warning(s), ${result.errors.length} error(s)`)
    process.exit(1)
  }
}
console.log(`built ${[...tools, library].map((t) => `${bundleRel}/${t}.mjs`).join(' ')}`)