// The ONE definition of how the pillar bundles are built.
//
// WHY this module exists (TRDD-TJ5EON8O): tests/bundle-no-aimaestro-stack.test.mjs asserts on the
// esbuild INPUT GRAPH — which modules can reach the shipped file. A hand-copied copy of these options
// inside the test would drift the first time the real build gains a `define`, an `external`, a
// `banner` or code splitting, and the guard would then be measuring a graph the shipped bundle no
// longer matches: green, and decorative. A guard that re-implements the thing it guards is not a
// guard, so both the build and the test read the options from here.
import { readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')
// The build root: the folder that src/, tsconfig.json and the build libraries (node_modules) are read from, and esbuild's
// working directory. With THREEP_BUILD_DEPS unset (a dev checkout, `npm run build`) it is the plugin root with its own
// node_modules. scripts/build_tools.py (TRDD-P0F9IGRW) sets it to the build-deps folder it fills: the build-only libraries
// that npm ci installs there from scripts/build-deps/, plus a fresh copy of src/ and tsconfig.json.
// WHY a copy and not the plugin's own src/: esbuild writes every module's path into the bundle (`// src/lib/...`,
// `// node_modules/gray-matter/...`), relative to its working directory. Libraries in a folder outside the plugin root
// would put ../ paths into the bundles, and they would no longer match the tracked ones byte for byte; with src/ and
// node_modules side by side under one root they match.
// WHY realpathSync: esbuild resolves symlinks, so a root reached through one (/tmp on macOS) would put ../ paths back.
const buildDeps = process.env.THREEP_BUILD_DEPS
export const buildRoot = realpathSync(buildDeps || root)
/** esbuild from the build root's node_modules. createRequire, because an ESM bare import cannot be pointed at a folder. */
export function loadEsbuild() {
  return createRequire(join(buildRoot, 'package.json'))('esbuild')
}

// The replacement of gray-matter's lib/engines.js (TRDD-P0F9IGRW), resolved under the BUILD root so esbuild writes the same
// `// scripts/gray-matter-engines.cjs` path into the bundle in a dev checkout and in the build-deps folder, where
// scripts/build_tools.py stages a copy of it beside src/. Why it exists: gray-matter's javascript engine calls `eval`, which CPV 5.30.0
// strict flags in a shipped binary; src/lib/gray-matter-nocache.ts never reaches that engine, so the replacement's throws change no behaviour.
export const grayMatterEngines = join(buildRoot, 'scripts/gray-matter-engines.cjs')
const noEvalEngines = {
  name: 'gray-matter-no-eval-engines',
  setup(build) {
    // gray-matter requires it twice: './lib/engines' from its index.js and './engines' from lib/defaults.js.
    build.onResolve({ filter: /^\.\/(lib\/)?engines(\.js)?$/ }, (args) =>
      args.importer.split('\\').join('/').includes('/node_modules/gray-matter/') ? { path: grayMatterEngines } : undefined)
  },
}

// The replacements of js-yaml 3.15.2's three !!js types (TRDD-P0F9IGRW), resolved under the build root like grayMatterEngines.
// Why they exist: lib/js-yaml/type/js/function.js compiles source text with `new Function` (two calls), which CPV 5.30.0
// flags CRITICAL (RC-125/RC-126) in a shipped binary, and default_full.js pulls it in with the regexp and undefined types.
// src/lib/gray-matter-nocache.ts parses only with safeLoad and FAILSAFE_SCHEMA, so none of the three is reachable; the stubs
// keep the tags registered but refuse every value.
const noJsYamlJsTypes = {
  name: 'js-yaml-no-js-types',
  setup(build) {
    // default_full.js requires '../type/js/undefined', '../type/js/regexp' and '../type/js/function'.
    build.onResolve({ filter: /^\.\.\/type\/js\/(function|regexp|undefined)(\.js)?$/ }, (args) =>
      args.importer.split('\\').join('/').includes('/node_modules/js-yaml/')
        ? { path: join(buildRoot, 'scripts', `js-yaml-js-${args.path.match(/(function|regexp|undefined)/)[1]}.cjs`) }
        : undefined)
  },
}

export const tools = ['trddgrep', 'prrdgrep', 'specgrep']
// Where the bundles live (TRDD-P0F9IGRW): bin/lib/<tool>.mjs, tracked and shipped as the plugin's prebuilt tools, exec'd by the
// bin/<tool> launchers. A subfolder, not bin/ itself: the plugin-setup mod writes a <DATA>/bin shim for every executable
// FILE in bin/ (shimTools of hooks/plugin-setup/logic.ts), and a bundle there would get a shim of its own. Named here
// ONCE so build.mjs and check-bundles.mjs cannot each spell the folder and drift apart; the bash launchers spell it too
// and cannot import it.
export const bundleRel = 'bin/lib'
export const bundleDir = join(root, bundleRel)
// The importable library bundle (TRDD-N5LFRS19 step 2): bin/lib/<library>.mjs. Named here ONCE so build.mjs, check-bundles.mjs
// and the bundle tests cannot each spell the name or the entry path and drift apart.
export const library = 'card-graph'

/**
 * Shared esbuild options.
 * `write: false` keeps the outputs in memory so a caller can read `metafile` without touching bin/lib/.
 * `outdir` still has to be a real path because esbuild resolves output names from it, but with
 * `write: false` nothing is created there.
 */
export function buildOptions({ version, outdir = bundleDir, write = true } = {}) {
  return {
    entryPoints: tools.map((t) => join(buildRoot, 'src/scripts', `${t}.mjs`)),
    outdir,
    outExtension: { '.js': '.mjs' },
    tsconfig: join(buildRoot, 'tsconfig.json'),
    // esbuild writes each module's path into the bundle relative to this folder; see buildRoot.
    absWorkingDir: buildRoot,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    external: ['better-sqlite3'],
    plugins: [noEvalEngines, noJsYamlJsTypes],
    define: { __PLUGIN_VERSION__: JSON.stringify(version) },
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
    logLevel: 'warning',
    write,
  }
}

/**
 * Options for the library bundle: the CLI options with only the entry replaced.
 * WHY a second build call and not a fourth entry in `tools` (TRDD-N5LFRS19 step 2): esbuild names an output from the
 * common ancestor of ALL entry points, so mixing src/scripts/* with src/lib/pillar/* would move the three CLI
 * bundles to bin/lib/scripts/*.mjs. The library bundle is the importable card reader for the K94 oracle (it exports
 * walkCards, cardGraph, readyQueueInput and runs no CLI); it shares every other option so it cannot drift from the CLIs.
 */
export function libraryBuildOptions(opts) {
  return { ...buildOptions(opts), entryPoints: [join(buildRoot, 'src/lib/pillar/card-graph.ts')] }
}

/**
 * The plugin version, read from .claude-plugin/plugin.json — the ONE place the build and the bundle-freshness
 * check both take it from (TRDD-RXMJ89G6). A copy in either caller could define a different
 * __PLUGIN_VERSION__ than the other, and the freshness comparison would then red on bin/lib/ instead of naming
 * the drift. Throws when the field is not a non-empty string.
 */
export function pluginVersion() {
  const version = JSON.parse(readFileSync(join(root, '.claude-plugin/plugin.json'), 'utf8')).version
  if (typeof version !== 'string' || version === '') {
    throw new Error('.claude-plugin/plugin.json has no version string')
  }
  return version
}
