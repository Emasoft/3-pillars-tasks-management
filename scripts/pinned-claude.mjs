// The Claude Code that GitHub installs for the mod tests, on this machine (TRDD-HNBZOTR4).
//
// WHY: the release of 0.3.0 passed every gate here with Claude Code 2.1.354 and failed on GitHub, whose workflows install a version of their
// own: its test kit did not hand on a value that three tests expect. So the mod tests also run with that version before a push.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const WORKFLOWS = ["ci.yml", "release.yml"];
const NPM = process.platform === "win32" ? "npm.cmd" : "npm";

/** The version that both workflows install. Throws when one names none, or when they differ. */
export function pinnedVersion(root) {
  const named = WORKFLOWS.map((name) => {
    const text = fs.readFileSync(path.join(root, ".github", "workflows", name), "utf8");
    const versions = [...text.matchAll(/^[^#\n]*@anthropic-ai\/claude-code@(\S+)/gm)].map((m) => m[1]);
    if (versions.length === 0 || versions.some((v) => !/^\d+\.\d+\.\d+$/.test(v))) throw new Error(`${name} installs no exact version of Claude Code`);
    return versions;
  }).flat();
  if (new Set(named).size !== 1) throw new Error(`the workflows install different versions of Claude Code: ${named.join(", ")}`);
  return named[0];
}

/** The version of a claude command, or null when it does not run. */
export function versionOf(command) {
  const r = spawnSync(command, ["--version"], { encoding: "utf8" });
  return r.status === 0 ? (/\d+\.\d+\.\d+/.exec(r.stdout)?.[0] ?? null) : null;
}

/** The program of a version that npm put in a folder: it is in the package for this system, and needs no install script. */
function programIn(folder) {
  const scope = path.join(folder, "node_modules", "@anthropic-ai");
  const packages = fs.existsSync(scope) ? fs.readdirSync(scope).filter((name) => name.startsWith("claude-code-")) : [];
  return packages.map((name) => path.join(scope, name, process.platform === "win32" ? "claude.exe" : "claude")).find((file) => fs.existsSync(file));
}

/** The path of the program of this version, fetched from npm once and then kept in the cache folder of the user. */
export function claudeOf(version, cache = path.join(os.homedir(), ".cache", "3-pillars", "claude-code")) {
  const folder = path.join(cache, version);
  const there = programIn(folder);
  if (there && versionOf(there) === version) return there;
  fs.mkdirSync(folder, { recursive: true });
  const r = spawnSync(NPM, ["install", "--prefix", folder, "--ignore-scripts", `@anthropic-ai/claude-code@${version}`], { encoding: "utf8" });
  const program = programIn(folder);
  if (r.status !== 0 || !program || versionOf(program) !== version) throw new Error(`Claude Code ${version} could not be fetched from npm: ${r.error?.message ?? r.stderr}`);
  return program;
}
