// The Claude Code that GitHub installs for the mod tests (TRDD-HNBZOTR4, TRDD-CQV6O4TO).
//
// WHY a pinned one: the release of 0.3.0 passed every gate here with Claude Code 2.1.354 and failed on GitHub, whose workflows installed a
// version of their own: its test kit did not hand on a value that three tests expect. So the mod tests also run with that version before a push.
// WHY a lock file: an exact version alone takes whatever the registry holds under it at that moment. .github/claude-code/ holds the version and
// the checksum of each package, and `npm ci` refuses one that differs. The folder is no part of the plugin: Claude Code installs only what the
// root of a plugin asks for.
//
// `node scripts/pinned-claude.mjs` fetches it and prints the folder of its program, which the workflows add to the PATH. For another version,
// change it in .github/claude-code/package.json and run `npm install --package-lock-only --ignore-scripts` in that folder.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const NPM = process.platform === "win32" ? "npm.cmd" : "npm";
const LOCKED = [".github", "claude-code"];

/** The exact version that the lock file of this repository holds. */
export function pinnedVersion(root) {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(root, ...LOCKED, name), "utf8"));
  const named = read("package.json").dependencies?.["@anthropic-ai/claude-code"];
  if (!/^\d+\.\d+\.\d+$/.test(named ?? "")) throw new Error(`.github/claude-code/package.json names no exact version of Claude Code, but ${named}`);
  const locked = read("package-lock.json").packages?.["node_modules/@anthropic-ai/claude-code"]?.version;
  if (locked !== named) throw new Error(`.github/claude-code/package-lock.json holds Claude Code ${locked}, and package.json ${named}`);
  return named;
}

/** The version of a claude command, or null when it does not run. */
export function versionOf(command) {
  const r = spawnSync(command, ["--version"], { encoding: "utf8" });
  return r.status === 0 ? (/\d+\.\d+\.\d+/.exec(r.stdout)?.[0] ?? null) : null;
}

/** The program of a version that npm put in a folder: it is in the package for this system, and needs no install script. */
function programIn(folder, version) {
  const scope = path.join(folder, "node_modules", "@anthropic-ai");
  const packages = fs.existsSync(scope) ? fs.readdirSync(scope).filter((name) => name.startsWith("claude-code-")) : [];
  const programs = packages.map((name) => path.join(scope, name, process.platform === "win32" ? "claude.exe" : "claude"));
  // An older npm fetches the Linux packages for both C libraries, and only one of them runs.
  return programs.find((file) => fs.existsSync(file) && versionOf(file) === version);
}

/** The path of the program of the pinned version, fetched from npm once and then kept in this folder. */
export function claudeOf(root, cache) {
  const version = pinnedVersion(root);
  const folder = path.join(cache, version);
  const there = programIn(folder, version);
  if (there) return there;
  fs.mkdirSync(folder, { recursive: true });
  for (const name of ["package.json", "package-lock.json"]) fs.copyFileSync(path.join(root, ...LOCKED, name), path.join(folder, name));
  const r = spawnSync(NPM, ["ci", "--ignore-scripts"], { cwd: folder, encoding: "utf8" });
  const program = r.status === 0 ? programIn(folder, version) : undefined;
  if (!program) throw new Error(`Claude Code ${version} could not be fetched from npm: ${r.error?.message ?? r.stderr}`);
  return program;
}

/** tests_dev/ is ignored by git, like every folder named so. */
export const cacheIn = (root) => path.join(root, "tests_dev", "claude-code");

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  console.log(path.dirname(claudeOf(root, cacheIn(root))));
}
