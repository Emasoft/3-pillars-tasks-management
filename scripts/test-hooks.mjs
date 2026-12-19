// Run the mods kit tests (hooks/tests/*.test.ts) on the git file set only (TRDD-HDBB2NNO).
//
// WHY: `claude plugin test <dir>` runs every *.test.ts under <dir> and ignores .gitignore. A probe with a
// failing test planted under a gitignored reports_dev/ folder ran it (1 pass, 1 fail). This repo's gitignored
// reports_dev/ holds many stale copies of hooks/tests/*.test.ts, so `claude plugin test .` ran them locally
// while a CI checkout has none. This script copies only what git tracks or would track (`git ls-files
// --cached --others --exclude-standard`) into a temp dir and runs the kit there, so CI and local runs
// execute the same file set.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const ls = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
  cwd: root,
  encoding: "buffer",
  maxBuffer: 1 << 28,
});
if (ls.error || ls.status !== 0) {
  console.error("git ls-files failed:", ls.error ?? ls.stderr.toString());
  process.exit(1);
}
const files = ls.stdout.toString("utf8").split("\0").filter((f) => f !== "");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "3p-hooks-kit-"));
let status = 1;
try {
  for (const rel of files) {
    const src = path.join(root, rel);
    let st;
    try {
      st = fs.lstatSync(src);
    } catch {
      continue; // listed but deleted from the working tree
    }
    if (!st.isFile()) continue;
    const dest = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    fs.chmodSync(dest, st.mode);
  }
  // TRDD-IEYM490T: the kit runs every test file at once. logic.test.ts measures wall time, and beside the other
  // files its linearity tests failed in two full runs (cause not established), so as a mitigation it runs alone,
  // after the rest. Same tests, same limits.
  const testFiles = files.filter((f) => /\.test\.tsx?$/.test(f));
  const alone = "hooks/tests/logic.test.ts";
  if (!testFiles.includes(alone)) throw new Error(`${alone} is not in the git file set`);
  const parked = path.join(tmp, `${alone}.parked`);
  fs.renameSync(path.join(tmp, alone), parked);
  const run = () => spawnSync("claude", ["plugin", "test", tmp], { stdio: "inherit" });
  const rest = run();
  // Both runs always happen, so one failure does not hide the other; either failure fails the gate.
  for (const f of testFiles) if (f !== alone) fs.rmSync(path.join(tmp, f), { force: true });
  fs.renameSync(parked, path.join(tmp, alone));
  const last = run();
  for (const r of [rest, last]) if (r.error) console.error("claude did not start:", r.error);
  status = rest.status === 0 && last.status === 0 ? 0 : 1;
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(status);
