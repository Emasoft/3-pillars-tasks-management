// Run the mods kit tests (hooks/tests/*.test.ts) on the git file set only (TRDD-HDBB2NNO).
//
// WHY: `claude plugin test <dir>` runs every *.test.ts under <dir> and ignores .gitignore. A probe with a
// failing test planted under a gitignored reports_dev/ folder ran it (1 pass, 1 fail). This repo's gitignored
// reports_dev/ holds many stale copies of hooks/tests/*.test.ts, so `claude plugin test .` ran them locally
// while a CI checkout has none. This script copies only what git tracks or would track (`git ls-files
// --cached --others --exclude-standard`) into a temp dir and runs the kit there, so CI and local runs
// execute the same file set.
//
// With names (`npm run test:hooks -- hooks/tests/switches.test.ts`) it runs only these test files, with the installed Claude Code.
//
// A run whose every failure is a timeout is followed by one more run of the affected test files alone, with the same
// tests and limits, and that run decides (hooks-timeouts.mjs says why). A failed assertion is never run again.
//
// The kit is part of Claude Code. When the installed version is not the one that GitHub installs, the tests run with both (pinned-claude.mjs).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { filesToRepeat } from "./hooks-timeouts.mjs";
import { cacheIn, claudeOf, pinnedVersion, versionOf } from "./pinned-claude.mjs";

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

/** Runs the kit of a claude command on a copy of the file set, with all test files or only the named ones: its exit code and its report. */
function runKit(claude, only) {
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
    const r = spawnSync(claude, ["plugin", "test", tmp], { encoding: "utf8", stdio: ["inherit", "pipe", "pipe"], maxBuffer: 1 << 28 });
    process.stdout.write(r.stdout ?? "");
    process.stderr.write(r.stderr ?? "");
    if (r.error) console.error("claude did not start:", r.error);
    return { status: r.error || r.status === null ? 1 : r.status, report: `${r.stdout ?? ""}\n${r.stderr ?? ""}` };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const named = process.argv.slice(2);
// A misspelled name would run nothing and pass.
const unknown = named.filter((name) => !files.includes(name) || !/\.test\.tsx?$/.test(name));
if (unknown.length) {
  console.error(`no test file of the mods: ${unknown.join(", ")} (give the path from the root of the repository)`);
  process.exit(2);
}

/** The exit code of the tests with one claude command. */
function check(claude) {
  const run = runKit(claude, named.length ? named : undefined);
  const again = run.status === 0 ? null : filesToRepeat(run.report);
  if (!again) return run.status;
  console.log(`\nEvery failure above is a timeout. These files run once more, alone: ${again.join(", ")}\n`);
  return runKit(claude, again).status;
}

const installed = versionOf("claude");
const pinned = pinnedVersion(root);
let status = check("claude");
if (status === 0 && installed !== pinned && !named.length) {
  console.log(`\nThe tests passed with the installed Claude Code ${installed}. GitHub installs ${pinned}: they run with that one too.\n`);
  status = check(claudeOf(root, cacheIn(root)));
  if (status !== 0) console.log(`\nThey fail with Claude Code ${pinned} only. Set a version with which they pass in .github/claude-code/ (scripts/pinned-claude.mjs says how).\n`);
}
// Not process.exit: it would cut a long report still on its way into a pipe.
process.exitCode = status;
