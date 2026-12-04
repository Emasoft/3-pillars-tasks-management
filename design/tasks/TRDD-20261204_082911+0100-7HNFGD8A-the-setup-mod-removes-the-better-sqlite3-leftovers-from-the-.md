---
trdd-id: 7HNFGD8A
title: the setup mod removes the better-sqlite3 leftovers from the plugin data folder
column: backburner
status: tasked
created: 2026-12-04T08:29:11+0100
updated: 2026-12-04T08:39:14+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-04T08:29:11+0100
parent-trdd: XIVKGKWM
---

# the setup mod removes the better-sqlite3 leftovers from the plugin data folder

## Task

The plugin-setup mod removes the better-sqlite3 leftovers that older versions installed in the plugin's data folder: `.src-version`, `.node-abi`, `node_modules/better-sqlite3` and a stale `.install.lock`. Split out of TRDD-XIVKGKWM (increment 3 step 2), whose acceptance does not cover it. Design: the section "## Design 2026-12-04" below.

## Decisions 2026-12-04 (main agent, after an advisor consult)

- Q1: option A. Reuse DEPS_LOCK_TAKE/FREE. `.install.lock.owner` is removed only by DEPS_LOCK_FREE under a matching token, never by the cleanup walker.
- Q2: accepted. Orphaned cached copies that still declare deps block the cleanup until Claude Code sweeps them; this prevents a reinstall ping-pong.
- Q3: accepted. A --plugin-dir copy (`<plugin>-inline` data folder) is never cleaned.
- Q4: an OS error gives outcome "failed" with a debug detail, and no person line. The retry is state-free, so a persistent error (for example EBUSY on a locked .node file on Windows) would repeat the line every session about a harmless leftover.
- Q5: the proposed label is rejected: the cleanup removes a fixed list, not "the ones no longer declared". Keep the label, or name exactly what it removes.
- Design fix required: `node_modules/better-sqlite3/package.json` is removed last, and only when everything else in that tree is gone. Otherwise a run cut midway leaves a tree with no package name, which the guards then treat as settled for good.
- Where the copied design below disagrees with these decisions (option B of Q1, the Q4 person line, the open-ended mutation check, its open questions), these decisions win.

## Acceptance

- [ ] The cleanup removes exactly the listed paths, only under the guards of the design, and never follows a link.
- [ ] A real-filesystem test cuts a removal midway; the second run completes it.
- [ ] One end-to-end run against a scratch plugins root (installed-copy layout, no deps-declaring copy) removes the leftovers; a second run starts no process.
- [ ] Three guard tests (link check, package-name check, lock-token check) each fail when that one guard is removed by hand; no other mutation runs.

## Approval log

- 2026-12-04T08:29:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-04T08:37:17+0100 — column → backburner by main-agent@3-pillars-tasks-management. leftovers are harmless; not on the path to publishing; design and decisions kept here

## Design 2026-12-04 (copied from the mods agent's report)

Where: register.ts runDeps, branch `config.deps === null && data !== null` (today `settled` "none") calls a new named function runLegacyCleanup($, ctx) (start.ts: the host follows only functions called by name). Pure parts in logic.ts: LEGACY_PATHS, installedCopy, copyNeedsDeps, legacyCleanupDecision, LEGACY_CLEAN (script string, like DEPS_LOCK_TAKE). Switch: existing `plugin-setup.deps`; off -> zero calls.
Paths removed (constants relative to DATA; never from config or input):
1. `.src-version` — regular file, <= 4 KiB.
2. `.node-abi` — regular file, <= 4 KiB.
3. `node_modules/better-sqlite3` — real dir whose package.json is a regular file with name "better-sqlite3".
4. `.install.lock` — Q1 A: through DEPS_LOCK_TAKE/FREE only (TAKE breaks a stale one, FREE removes the folder and its owner record `.install.lock.owner`, which is NOT in the allowlist). Q1 B: removed only when an empty real dir older than 600000 ms with no `.install.lock.owner`.
Never removed: node_modules as a whole; node_modules/{bindings, prebuild-install and its deps}, node_modules/.package-lock.json, DATA/package.json and DATA/package-lock.json (manifest copies the old deps step wrote), crash temp files `.install.lock.owner.<pid>-<hex>`. Harmless; the launchers still put DATA/node_modules on NODE_PATH but nothing requires from it.
Runs only when ALL hold; else removes nothing, outcome "none" + debug detail naming the reason:
1. deps switch on; config.deps null; DATA known.
2. Installed-copy layout: root = <P>/cache/<mkt>/<plugin>/<ver>, DATA = <P>/data/<id>, same <P>, id = `<plugin>@<mkt>` with every byte outside [A-Za-z0-9_-] -> "-" (the installedDataDir rule of bin/trddgrep.mjs; P need not be named plugins, so CLAUDE_CODE_PLUGIN_CACHE_DIR works). A --plugin-dir copy (DATA `<plugin>-inline`) never qualifies: older checkouts or builds_dev copies can share that DATA and cannot be enumerated (Q3).
3. A countable leftover exists, decided with no process: $.fs.list(DATA) (entries as they stand, isLink, size) and, only if node_modules is a real dir, $.fs.list(DATA/node_modules) and $.fs.read of node_modules/better-sqlite3/package.json. Countable = the guards of step b pass: stamp a regular file <= 4 KiB; node_modules and node_modules/better-sqlite3 real dirs, package name "better-sqlite3"; under Q1 A also `.install.lock` or `.install.lock.owner` present. Nothing countable -> no process (steady state after the first success, and for guard-kept items).
4. Older-copy guard: for every marketplace dir M under <P>/cache whose `<plugin>@<M>` sanitizes to basename(DATA), every entry of <P>/cache/<M>/<plugin>/ other than root (dirs and links) is read: needs-deps when its setup.config.json parses with `deps` a non-null object, or it has scripts/ensure-deps.sh, or setup.config.json is missing/unreadable/invalid (fail closed). Any needs-deps copy -> skip this session. Orphaned copies (`.orphaned_at`) COUNT: a session that loaded one keeps running, and a /clear or resume re-fires its session start (start.ts comment), whose runDeps reads its own config and reinstalls. Claude Code sweeps them 14 days after the update (plugin loading reference, "Cleanup of previous versions"), so the cleanup runs at the first session start after the last deps-declaring copy is gone (Q2). Any list/read error -> fail closed. No ping-pong: cleanup and any reinstalling copy never coexist in the cache.
5. A Node >= RULES_NODE_MIN (18), found as the shims function finds one (findNode, no ABI, no top).
Steps (node -e with the picked Node, argv list, no shell):
a. DEPS_LOCK_TAKE <DATA>/.install.lock <CLAUDE_PID> 600000. Token null (live or non-stale holder, e.g. an old ensure-deps.sh or old mod install) -> no poll (session.start budget), outcome "busy" detail only, retry next session.
b. LEGACY_CLEAN <DATA> <lock> <token>:
   - token check as DEPS_STEP_RUN (record holds token and names the folder), else exit LOCK_LOST, nothing removed.
   - DATA lstat must be a real dir, not a link, else nothing removed. Ancestors of DATA are not checked (a symlinked ~/.claude is normal); every component from DATA down is lstat-checked.
   - Stamps FIRST (.src-version, .node-abi): ENOENT -> absent; link / not regular / > 4 KiB -> kept with reason; else unlink. WHY first: an older copy installed later sees no stamps and runs a full npm ci, never a half-removed tree with valid stamps.
   - node_modules: lstat real dir (link -> keep). node_modules/better-sqlite3: lstat real dir (link -> keep, not unlinked: may be an npm link); package.json name check; realpath(target) === join(realpath(DATA), "node_modules", "better-sqlite3") (race guard). Own walker: readdir withFileTypes; link or file -> unlink the entry itself, never its target; dir -> recurse then rmdir. No fs.rmSync recursive (own walker makes no-follow explicit and testable).
   - prints {removed, kept:[{rel, why}], absent}; exit 0; unexpected throw -> exit 1, reason on stderr.
c. DEPS_LOCK_FREE in finally (record then folder, only while they hold this token).
Idempotent and terminal: no marker file; nothing countable present -> no process; a cut run leaves a subset (incl. its own lock, Q1 A) that the next run finishes; guard-kept items never trigger again; only OS errors retry.
Report: removed -> new deps outcome "removed", removed paths in detail, no person line. Kept by a guard (link, wrong package name, oversize or non-regular stamp) -> SETTLED: outcome "none", debug detail only, no person line; it stops re-running because the precheck (condition 3) applies the same guards and does not count such an item as a leftover, so the next session starts no process. OS error -> outcome "failed", one person line (path, reason, "harmless, tried again at the next session start"), retried (Q4). Skipped for an older copy -> "none", detail names the copy and why. Lock held -> "busy", detail only.
Tests (with the implementation):
- hooks/tests/plugin-setup-logic.test.ts: LEGACY_PATHS exact list, none absolute or with ".."; installedCopy rows (posix, win32, -inline, id mismatch, extra segment, custom plugins root; agrees with bin/trddgrep.mjs installedDataDir on shared cases); copyNeedsDeps rows (deps object / null / bad JSON / no config / ensure-deps.sh); legacyCleanupDecision rows (off, not installed, nothing present, blocking copy incl. orphaned, clean).
- hooks/tests/plugin-setup-io.test.ts (fake world): argv order take -> clean -> free; zero processes when nothing present, when a copy needs deps, on layout mismatch; lock held -> no clean; switch off -> zero calls; free runs when clean throws.
- tests/plugin-setup-scripts.test.mjs (real fs, where the lock scripts are tested): removes the three; second run no-op; link at node_modules/better-sqlite3 kept, target intact; node_modules a link -> kept; link inside the tree to an outside dir with a sentinel -> link gone, sentinel intact; wrong package name -> kept; node_modules/bindings intact; token mismatch -> LOCK_LOST, nothing removed; DATA a link -> nothing removed; stamp > 4 KiB kept.
- Mutation check of each guard on a scratch copy.
Questions for the coordinator:
- Q1 (lock): A (recommended) reuse DEPS_LOCK_TAKE/FREE; `.install.lock` AND `.install.lock.owner` count as leftovers (condition 3), so a stale lock of an old install, or this run's own lock stranded by a cut between LEGACY_CLEAN and FREE (start.ts: timer work is cut at /exit), triggers the next run: TAKE breaks it (dead CLAUDE_PID at once, else after 600000 ms) and FREE removes folder and record. Needs your OK for `.install.lock.owner` (outside the allowlist). B lock-free: never touches `.owner`; removes `.install.lock` only when it is an empty real dir older than 600000 ms with no `.install.lock.owner` beside it; a lock with a record is settled (debug detail, not a trigger), so it may stay forever. B must tolerate ENOENT/ENOTEMPTY at every walker step: two sessions of THIS version cleaning at once is the common race (A serializes them), a swept old installer the rare one.
- Q2: orphaned copies block the cleanup (up to 14 days after the update): accept?
- Q3: the dev `<plugin>-inline` DATA is never cleaned: accept?
- Q4: OS error (EACCES/EPERM/EBUSY) -> outcome "failed" + person line, retried every session start, so a persistent error repeats the line each session (state-free); or debug log only? Guard-kept items are settled either way (see Report).
- Q5: relabel the deps switch? Label lives only at hooks/plugin-setup/start.ts:28; no test in hooks/ or tests/ asserts it (searched typescript, javascript). Proposed: "Install the extra dependencies in the data folder, and remove the ones no longer declared".
Not in scope, not done: removing the mod's now-unused deps install paths (config-driven, still valid for a config with deps).
