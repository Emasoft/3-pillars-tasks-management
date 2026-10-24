// Baseline type-check gate (TRDD-7KY62GNB).
// WHY a baseline: the code lifted from ai-maestro carries 27 pre-existing type errors
// (missing sibling modules, implicit any). A gate that is always red is no gate, so: any error NOT in
// tests/typecheck-baseline.txt fails the build, while the known ones are tracked for burn-down.
// Entries are "<path>\t<code>" with line numbers stripped so unrelated edits do not churn the baseline.
// Baseline entries that no longer occur are listed so the baseline can be shrunk.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
const r = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.json', '--pretty', 'false'], { cwd: root, encoding: 'utf8' });
if (r.error || r.status === null) {
  console.error(`typecheck: could not run tsc: ${r.error ?? 'killed by signal ' + r.signal}`);
  process.exit(2);
}
const out = r.stdout + r.stderr;
const re = /^(.+)\(\d+,\d+\): error (TS\d+):/;
const found = [];
for (const line of out.split('\n')) {
  const m = re.exec(line);
  if (m) found.push(`${m[1]}\t${m[2]}`);
}
if (r.status !== 0 && found.length === 0) {
  console.error(out);
  console.error('typecheck: tsc failed without parseable errors');
  process.exit(2);
}
const baseline = readFileSync(join(root, 'tests', 'typecheck-baseline.txt'), 'utf8').split('\n').filter(Boolean);
const left = new Map();
for (const b of baseline) left.set(b, (left.get(b) ?? 0) + 1);
const fresh = [];
for (const f of found) {
  const n = left.get(f) ?? 0;
  if (n > 0) left.set(f, n - 1);
  else fresh.push(f);
}
if (fresh.length) {
  console.error(`typecheck: ${fresh.length} NEW error(s):`);
  for (const f of fresh) console.error(`  ${f.replace('\t', '  ')}`);
  for (const line of out.split('\n')) {
    const m = re.exec(line);
    if (m && fresh.includes(`${m[1]}\t${m[2]}`)) console.error(line);
  }
}
const gone = [...left].filter(([, n]) => n > 0);
for (const [k, n] of gone) console.log(`resolved (remove from baseline): ${k.replace('\t', '  ')} x${n}`);
console.log(`${baseline.length - gone.reduce((a, [, n]) => a + n, 0)} baseline errors remain`);
process.exit(fresh.length ? 1 : 0);
