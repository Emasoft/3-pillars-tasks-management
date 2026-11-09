// The ONE definition of how the pillar bundles are built.
//
// WHY this module exists (TRDD-TJ5EON8O): tests/bundle-no-aimaestro-stack.test.mjs asserts on the
// esbuild INPUT GRAPH — which modules can reach the shipped file. A hand-copied copy of these options
// inside the test would drift the first time the real build gains a `define`, an `external`, a
// `banner` or code splitting, and the guard would then be measuring a graph the shipped bundle no
// longer matches: green, and decorative. A guard that re-implements the thing it guards is not a
// guard, so both the build and the test read the options from here.
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')
export const tools = ['trddgrep', 'prrdgrep', 'specgrep']

/**
 * Shared esbuild options.
 * `write: false` keeps the outputs in memory so a caller can read `metafile` without touching dist/.
 * `outdir` still has to be a real path because esbuild resolves output names from it, but with
 * `write: false` nothing is created there.
 */
export function buildOptions({ version, outdir = join(root, 'dist'), write = true } = {}) {
  return {
    entryPoints: tools.map((t) => join(root, 'src/scripts', `${t}.mjs`)),
    outdir,
    outExtension: { '.js': '.mjs' },
    tsconfig: join(root, 'tsconfig.json'),
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    external: ['better-sqlite3'],
    define: { __PLUGIN_VERSION__: JSON.stringify(version) },
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
    logLevel: 'warning',
    write,
  }
}
