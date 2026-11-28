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
  const r = spawnSync("claude", ["plugin", "test", tmp], { stdio: "inherit" });
  if (r.error) {
    console.error("claude did not start:", r.error);
  } else if (r.status !== null) {
    status = r.status;
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(status);
