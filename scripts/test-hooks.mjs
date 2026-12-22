// Run the mods kit tests (hooks/tests/*.test.ts) on the git file set only (TRDD-HDBB2NNO).
//
// WHY: `claude plugin test <dir>` runs every *.test.ts under <dir> and ignores .gitignore. A probe with a
// failing test planted under a gitignored reports_dev/ folder ran it (1 pass, 1 fail). This repo's gitignored
// reports_dev/ holds many stale copies of hooks/tests/*.test.ts, so `claude plugin test .` ran them locally
// while a CI checkout has none. This script copies only what git tracks or would track (`git ls-files
// --cached --others --exclude-standard`) into a temp dir and runs the kit there, so CI and local runs
// execute the same file set.
//
// A run whose every failure is a timeout is followed by one more run of the affected test files alone, with the same
// tests and limits, and that run decides (hooks-timeouts.mjs says why). A failed assertion is never run again.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { filesToRepeat } from "./hooks-timeouts.mjs";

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

/** Runs the kit on a copy of the file set, with all test files or only the named ones: its exit code and its report. */
function runKit(only) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "3p-hooks-kit-"));
  try {
    for (const rel of files) {
      if (only && /\.test\.tsx?$/.test(rel) && !only.includes(rel)) continue;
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
    const r = spawnSync("claude", ["plugin", "test", tmp], { encoding: "utf8", stdio: ["inherit", "pipe", "pipe"], maxBuffer: 1 << 28 });
    process.stdout.write(r.stdout ?? "");
    process.stderr.write(r.stderr ?? "");
    if (r.error) console.error("claude did not start:", r.error);
    return { status: r.error || r.status === null ? 1 : r.status, report: `${r.stdout ?? ""}\n${r.stderr ?? ""}` };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

let run = runKit();
const again = run.status === 0 ? null : filesToRepeat(run.report);
if (again) {
  console.log(`\nEvery failure above is a timeout. These files run once more, alone: ${again.join(", ")}\n`);
  run = runKit(again);
}
// Not process.exit: it would cut a long report still on its way into a pipe.
process.exitCode = run.status;
