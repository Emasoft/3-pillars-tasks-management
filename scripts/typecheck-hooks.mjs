// Type-check of hooks/ with the plugin's own types (TRDD-7GHP3BID).
// WHY this command exists: hooks/tsconfig.json extends ../.claude-plugin/types/tsconfig.json. Claude Code writes that
// folder only on an interactive load of the plugin, so without this command hooks/ has no tracked type-check.
// WHY a wrapper tsconfig and not a copy: a fresh temporary tsconfig.json that only "extends" the types folder and
// "include"s the real <root>/hooks checks the real files in place. A staged copy of hooks/ or of the types folder
// could drift from the originals and pass while the real tree fails. The command writes nothing else anywhere and
// never writes into <root>/.claude-plugin/types.
// WHY own types first: the plugin's own folder (.claude-plugin/types) is the one the real build sees. A borrowed folder
// (argument or THREEP_HOOKS_TYPES) is a fallback for a tree that has not been loaded live yet; its tool-input
// declarations are those of the session that wrote it.
// WHY the stale refusal: the declarations are version-specific (line 1 names the Claude Code version that wrote them).
// Checking against declarations of another version proves nothing, so a mismatch with `claude --version` exits 3.
// WHY the listed-files proof: tsc exits 0 when its include matches zero files. Every .ts/.tsx file under hooks/ must be
// a whole line of the --listFiles output, and zero such files is a failure, so a green run means the files were read.
// No baseline, no fallback, no retry.
// Usage: typecheck-hooks.mjs [<types-folder>]
// Exit: 0 clean; 1 tsc errors or a hooks file not checked; 2 usage or missing input; 3 stale types.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
const VERSION_RE = /\d+\.\d+\.\d+/;

function missingIn(folder) {
  return ['claude-code/index.d.ts', 'tsconfig.json'].filter((f) => !existsSync(join(folder, f)));
}

function listSources(dir) {
  const found = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) found.push(...listSources(p));
    else if (e.isFile() && /\.tsx?$/.test(e.name)) found.push(p);
  }
  return found;
}

function pickTypes() {
  const own = join(root, '.claude-plugin', 'types');
  if (missingIn(own).length === 0) return { folder: own, kind: 'own' };
  const candidates = [
    ['argument', process.argv[2]],
    ['THREEP_HOOKS_TYPES', process.env.THREEP_HOOKS_TYPES],
  ];
  for (const [label, value] of candidates) {
    if (!value) continue;
    const folder = resolve(value);
    const missing = existsSync(folder) ? missingIn(folder) : ['the folder itself'];
    if (missing.length) {
      console.error(`typecheck-hooks: ${label} ${folder} is not a types folder; missing: ${missing.join(', ')}`);
      return null;
    }
    return { folder, kind: 'borrowed' };
  }
  console.error(
    'typecheck-hooks: no types folder found. Claude Code writes <root>/.claude-plugin/types/ on an interactive load of a ' +
      'plugin that has a hooks module; pass the path of such a folder written by the installed Claude Code version ' +
      '(first argument or THREEP_HOOKS_TYPES).',
  );
  return null;
}

function main() {
  const types = pickTypes();
  if (!types) return 2;
  const folder = realpathSync(types.folder);
  console.log(`types folder: ${folder} (${types.kind})`);
  if (types.kind === 'borrowed') {
    console.log('note: the tool-input declarations of a borrowed folder are those of the session that wrote it');
  }

  const head = readFileSync(join(folder, 'claude-code', 'index.d.ts'), 'utf8').split('\n', 1)[0];
  const written = /^\/\/ Written by Claude Code (\d+\.\d+\.\d+)\.\s*$/.exec(head)?.[1];
  if (!written) {
    console.error(`typecheck-hooks: cannot read the version from line 1 of claude-code/index.d.ts: ${head}`);
    return 2;
  }
  const cv = spawnSync('claude', ['--version'], { encoding: 'utf8' });
  if (cv.error || cv.status !== 0) {
    console.error(`typecheck-hooks: cannot run claude --version: ${cv.error ?? 'exit ' + cv.status}`);
    return 2;
  }
  const installed = VERSION_RE.exec(cv.stdout)?.[0];
  if (!installed) {
    console.error(`typecheck-hooks: no version in the output of claude --version: ${cv.stdout}`);
    return 2;
  }
  console.log(`types written by Claude Code ${written}; installed Claude Code ${installed}`);
  if (written !== installed) {
    console.error(`typecheck-hooks: stale types: written by ${written}, installed ${installed}`);
    return 3;
  }

  if (!existsSync(tsc)) {
    console.error(`typecheck-hooks: compiler missing: ${tsc}`);
    return 2;
  }
  const tv = spawnSync(process.execPath, [tsc, '--version'], { encoding: 'utf8' });
  if (tv.error || tv.status !== 0) {
    console.error(`typecheck-hooks: cannot run tsc --version: ${tv.error ?? 'exit ' + tv.status}`);
    return 2;
  }
  console.log(`tsc: ${tv.stdout.trim()}`);

  const hooks = realpathSync(join(root, 'hooks'));
  const sources = listSources(hooks);
  const work = mkdtempSync(join(tmpdir(), 'threep-typecheck-hooks-'));
  let out;
  let status;
  try {
    writeFileSync(
      join(work, 'tsconfig.json'),
      JSON.stringify({ extends: join(folder, 'tsconfig.json'), include: [hooks] }, null, 2),
    );
    const r = spawnSync(process.execPath, [tsc, '--noEmit', '--listFiles', '--pretty', 'false', '-p', work], {
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
    });
    if (r.error || r.status === null) {
      console.error(`typecheck-hooks: could not run tsc: ${r.error ?? 'killed by signal ' + r.signal}`);
      return 2;
    }
    out = r.stdout + r.stderr;
    status = r.status;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }

  const lines = out.split('\n').map((l) => l.replace(/\r$/, ''));
  const errorLines = lines.filter((l) => /error TS\d+/.test(l));
  const listed = new Set(lines);
  const unchecked = sources.filter((f) => !listed.has(f));
  console.log(`error lines: ${errorLines.length}`);
  console.log(`hooks files: ${sources.length}, among the checked files: ${sources.length - unchecked.length}`);
  for (const l of errorLines) console.log(l);
  for (const f of unchecked) console.log(`not checked: ${f}`);
  if (status !== 0 && errorLines.length === 0) console.log(out);
  return status === 0 && sources.length > 0 && unchecked.length === 0 ? 0 : 1;
}

process.exit(main());
