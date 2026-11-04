// Bundles each pillar CLI into one self-contained ESM file under dist/.
// Why the banner: bundled CJS deps (gray-matter) call require("fs"); in an ESM
// bundle esbuild's require shim throws "Dynamic require of fs is not supported"
// unless a real require is in scope (proven in the Step 3 relocatability run).
// Why better-sqlite3 is external: it is a native addon, installed per node ABI
// into ${CLAUDE_PLUGIN_DATA} by scripts/ensure-deps.sh.
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const tools = ['trddgrep', 'prrdgrep', 'specgrep']
// WHY embed the version (TRDD-E5TV4T47): `<tool> --version` is a frozen contract the janitor checks on an explicit
// path, and an installed bundle must answer it with no plugin.json lookup at run time. A plugin.json without a
// version string fails the build rather than shipping a bundle that prints "undefined".
const pluginVersion = JSON.parse(readFileSync(join(root, '.claude-plugin/plugin.json'), 'utf8')).version
if (typeof pluginVersion !== 'string' || pluginVersion === '') {
  console.error('build: .claude-plugin/plugin.json has no version string')
  process.exit(1)
}

const result = await build({
  entryPoints: tools.map((t) => join(root, 'src/scripts', `${t}.mjs`)),
  outdir: join(root, 'dist'),
  outExtension: { '.js': '.mjs' },
  tsconfig: join(root, 'tsconfig.json'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  external: ['better-sqlite3'],
  define: { __PLUGIN_VERSION__: JSON.stringify(pluginVersion) },
  banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  logLevel: 'warning',
})
if (result.warnings.length || result.errors.length) {
  console.error(`build: ${result.warnings.length} warning(s), ${result.errors.length} error(s)`)
  process.exit(1)
}
console.log(`built ${tools.map((t) => `dist/${t}.mjs`).join(' ')}`)
