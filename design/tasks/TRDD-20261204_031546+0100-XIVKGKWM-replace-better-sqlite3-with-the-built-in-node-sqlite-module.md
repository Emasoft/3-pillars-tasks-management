---
trdd-id: XIVKGKWM
title: Replace better-sqlite3 with the built-in node sqlite module
column: dev
status: tasked
created: 2026-12-04T03:15:46+0100
updated: 2026-12-04T05:59:22+0100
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
approval-datetime: 2026-12-04T03:15:46+0100
---

# Replace better-sqlite3 with the built-in node sqlite module

## Task

Replace the native better-sqlite3 dependency (12.11.1, installed per Node ABI into CLAUDE_PLUGIN_DATA by the setup mod) with the Node built-in node:sqlite, so the shipped plugin needs no native addon on any platform.

## USER rule (verbatim, ~/.claude/rules/ship-plugins-with-precompiled-binaries.md, 2026-12-03)

"Prefer a platform built-in to a native dependency, for example Node's `node:sqlite` instead of `better-sqlite3`. (A built-in needs no binary on any platform and never breaks on a new runtime ABI.)"

## Facts measured 2026-12-04 (main agent)

- better-sqlite3 is used in src/lib/pillar/sqlite-loader.ts, index-db.ts, index-verify.ts, index-build.ts, src/scripts/trddgrep.mjs and the setup mod tests hooks/tests/plugin-setup-logic.test.ts and plugin-setup-io.test.ts.
- API calls in src/lib/pillar: .get( 23, db.pragma 12, db.close 9, db.prepare 8, .run( 8, db.exec 7, .all( 4, db.transaction 2. node:sqlite DatabaseSync has prepare/exec/close and StatementSync get/run/all, but no pragma() helper and no transaction() wrapper: those become exec/prepare calls and an explicit BEGIN/COMMIT/ROLLBACK.
- require("node:sqlite") loads on Node 22.23.5 and 26.13.1 (the launchers accept 22-26); Node 22 prints an ExperimentalWarning to stderr, which the CLIs must not leak into their output contract.

## Acceptance

- [ ] No tracked file imports better-sqlite3; package.json drops it and @types/better-sqlite3; the setup mod no longer installs it or stamps a Node ABI for it.
- [ ] The index opens, builds, verifies and self-heals as before: the index test files pass on Node 22 and 26, and stderr carries no ExperimentalWarning from a CLI run.
- [ ] The full suite passes once on the closing commit.

## Approval log

- 2026-12-04T03:15:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-04T03:23:11+0100 — column → design by main-agent@3-pillars-tasks-management. probes done; design recorded
- 2026-12-04T03:42:44+0100 — column → dev by main-agent@3-pillars-tasks-management. increment 1 is being built by a worker

## Probes 2026-12-04

- Scratch script on Node 22.23.5 and 26.13.1 (identical results): FTS5 virtual tables work; an index built today by better-sqlite3 (WAL, user_version 5, application_id 1281849066) opens, integrity_check ok, all nine tables present; rows have a null prototype (assert.deepStrictEqual against a plain object would fail); a named-parameter object with an extra key throws ERR_INVALID_STATE 'Unknown named parameter' (better-sqlite3 ignores extras); readOnly on a missing file throws errcode 14 and creates nothing, a writable open creates the file (no fileMustExist option).
- Errors: every SQLite failure throws code 'ERR_SQLITE_ERROR' with the result in numeric errcode (5 busy 'database is locked', 26 'file is not a database', 14 cannot open) and errstr. isBusyError (index-db.ts:387-390) reads code.startsWith('SQLITE_BUSY'|'SQLITE_LOCKED'), so without a mapping a busy index reads as damage: the heal-a-healthy-index bug of TRDD-65ECACCW again.
- ? INFERRED, not measured: node:sqlite needs --experimental-sqlite before Node 22.13.0; find-node.sh admits any 22.x (NATIVE_MIN=22), so the floor rises above 22.x; the next line (Node docs, FTS5) sets it, superseding the 22.13 guess first written here. NATIVE_MAX=26 exists only for the better-sqlite3 prebuilds (find-node.sh:18-21).
- Node floor, from the Node docs history table (nodejs.org/docs/latest-v22.x/api/sqlite.html): node:sqlite unflagged in v22.13.0 and v23.4.0, added in v22.5.0. Third-party reports (github.com/vib795/agent-memory PR 47, feffef/terrarium issue 2071) say 22.13 lacked FTS5 until about 22.16; not measured here. Increment 1 probes FTS5 at load so a Node without it falls back to the walk; increment 2 sets the floor (22.16 unless measured lower). A file: URL with mode=rw opens an existing file read-write and refuses a missing one (errcode 14, nothing created), measured on 22.23.5 and 26.13.1: it replaces fileMustExist without a check-then-open race.
- Floor probe attempt FAILED to measure (2026-12-04): npx -y node@22.13.0 and node@22.15.0 both ran the host Node 26.13.1 (the probe's own 'node:' line says so), so nothing below 22.23.5 was measured. Not repeated: Homebrew holds only node@22 and node@26 and no fnm, volta or n is on PATH (nvm, mise and asdf were not checked), and fetching an unpinned Node binary was flagged as a supply-chain risk. Decision: the floor comes from the Node docs (22.13.0 unflagged); FTS5 and the mode=rw URL open are to be guarded at load time by the loader's probe, which throws SqliteUnavailableError (walk fallback) instead of letting an old Node reach the index. CORRECTION the same day: the worker's first probe opened ':memory:' and checked FTS5 only, never the URL path; the URL-open check was sent to the worker after review and is not in the code until increment 1 is committed.

## Design 2026-12-04

- Increment 1 (src, one commit, every commit runnable): sqlite-loader.ts loads node:sqlite lazily and returns a thin adapter over DatabaseSync: pragma(sql, {simple}) via prepare; transaction(fn) returning a callable with .immediate() that runs BEGIN IMMEDIATE / COMMIT / ROLLBACK on throw; an open option fileMustExist checked before the open; errors rethrown with code mapped from errcode & 0xff (5 SQLITE_BUSY, 6 SQLITE_LOCKED, 11 SQLITE_CORRUPT, 26 SQLITE_NOTADB, else SQLITE_ERROR) so isBusyError and the heal classifier read the same strings. The load stays lazy; SqliteUnavailableError and the walk fallback stay; the Node 22 ExperimentalWarning is silenced only around the load. Consumers (index-db, index-verify, index-build, trddgrep.mjs) change only their type import.
- Increment 2: package.json drops better-sqlite3 and @types/better-sqlite3 (lockfile regenerated); scripts/build_tools.py drops --external:better-sqlite3; npm test drops ensure-dev-binding; find-node.sh floor 22.13 and no ceiling reason; launchers and the Windows node entry drop THREEP_DEPS_DIR and the .node-abi check; CI, README and rules text swept.
- Increment 3 (mods-expert-developer agent only, hooks/plugin-setup): (narrowed 2026-12-04 by (f): setup.config.json deps goes null in increment 2 step 5) the .node-abi and lock stamps go, and the stale node_modules and stamps left in users' data folders are removed once.
- Increment 2 also moves the tests (review finding, 2026-12-04): 55 test files under tests/ name better-sqlite3, THREEP_DEPS_DIR or loadSqlite (grep -rlE 'better-sqlite3|THREEP_DEPS_DIR|loadSqlite' tests); each moves to node:sqlite, the adapter or no deps dir before package.json drops better-sqlite3. Files importing better-sqlite3 directly: none (wrong: tests/index-location-gaps.test.mjs required it at three sites, ported in dcc2919; the 55 is a combined count, see (f)).

## Increment 1 state 2026-12-04

- PAUSED on the owner instruction relayed by the llm-externalizer session (host swap-thrashing, 04:03; no heavy work until the owner says load is normal). Increment 1 is NOT committed: it lives only in stash@{0}, message 'WIP XIVKGKWM inc1 node:sqlite adapter; Node 22 fails tests 36,39,49 of index-location-gaps (unverified cause); not reviewed'. Files: src/lib/pillar/{sqlite-loader,index-db,index-verify,index-build}.ts, src/scripts/trddgrep.mjs, bin/lib/trddgrep.mjs, tests/sqlite-data-dir.test.mjs, and the new tests/sqlite-adapter.test.mjs (in the stash's untracked parent).
- RESTORE BY PATH, never a plain pop: the stash also captured the O1QUN35P card rename that 5775806/05107ec later committed with newer box text. Use: git checkout stash@{0} -- <the seven tracked paths>; git checkout stash@{0}^3 -- tests/sqlite-adapter.test.mjs; then git stash drop only after the commit.
- Worker report (reports_dev/sonnet-worker/xivkgkwm/20261204_040726+0100-xivkgkwm-inc1.md), read by the main agent 2026-12-04; its claims, not yet checked by the main agent: Node 26 102/102, Node 22 99/102 with tests 36, 39, 49 of tests/index-location-gaps.test.mjs failing ERR_DLOPEN_FAILED because those tests open better-sqlite3 themselves (built for ABI 147); a direct Node 22 run builds an index with empty stderr; no named-parameter calls and no row-prototype dependence in src. Main agent to run the three tests on Node 22 at HEAD and on the restored tree, and port them to node:sqlite, before the commit.
- Kept from the worker (accepted): PRAGMA busy_timeout = 5000 in the constructor, because node:sqlite waits 0 ms by default and better-sqlite3 waits 5000, and openIndex reads pragmas before applyPragmas sets the timeout. Still to do in increment 1: SqliteUnavailableError names which check failed (import, FTS5 or URL open); the better-sqlite3 comments left at index-db.ts ~937 and index-verify.ts 76, 282.
- The stash commit is 89e7b6e (stash@{0} at 04:36; the index moves if another stash is pushed). Restore the paths from 89e7b6e, and the untracked test from its third parent 89e7b6e^3. The worker's busy_timeout reasons are still its claims, unchecked. The worker also deleted 5 THREEP_DEPS_DIR resolution cases from tests/sqlite-data-dir.test.mjs; confirm they are obsolete, not failing, before the commit.
- 05:25: increment 1 is restored in the working tree (7 tracked files match 89e7b6e; tests/sqlite-adapter.test.mjs untracked), uncommitted. Refer to the backup by hash 89e7b6e only: it is now stash@{1}. stash@{0} is 75aa08e, the git guard's auto-backup-restore-20261204_051011 of the same 7 files; drop it with 89e7b6e after the commit. tests/index-location-gaps.test.mjs: the three better-sqlite3 opens (lines 379, 471, 696) and three readonly options (380, 472, 712) are ported to node:sqlite, untested. The Node 22 failures came from that file's own better-sqlite3 open, so Node 22 stays unproven until the ported tests run. Still to do: run the 3 filtered tests on Node 22 and 26 when the 1-min load is under 40 for several readings; error message names the failed check; reword better-sqlite3 comments (index-db.ts 936, index-verify.ts 75, 281); check the 5 deleted THREEP_DEPS_DIR cases are obsolete; check busy_timeout reasons; build, check:bundles, typecheck, adapter + index test files on Node 22 and 26; commit.
- 05:35: increment 1 committed as dcc2919. Checks: build, typecheck, check:bundles exit 0; sqlite-adapter 18/18, sqlite-data-dir 7/7, index-location-gaps 27/27 on Node 22.23.5 and 26.13.1. The error names the failed step (import, open, FTS5, URL open). The 5 deleted THREEP_DEPS_DIR loader cases are obsolete: src/lib no longer reads THREEP_DEPS_DIR. busy_timeout 5000 at open keeps better-sqlite3's default timeout (node:sqlite's is 0). Stashes 75aa08e and 89e7b6e are now redundant; dropping them needs a guard confirmation each, so they stay. Next: increment 2.
- 05:40 measured: PRAGMA busy_timeout on a fresh connection is 0 for node:sqlite DatabaseSync (Node 22.23.5 and 26.13.1) and 5000 for better-sqlite3 (Node 26.13.1). So the adapter's 5000 at open keeps the old behaviour; dcc2919's claim is now measured. Before increment 2: baseline the other index test files (archive-index, index-resilience, index-duplicate-blockers, index-location, plus the files that call the index modules by name: registry, positional-args, verify-all-spellings, mmwhlvn5-texts; no test files exist under the names index-db, index-build, index-verify, heal or busy) one at a time on Node 22 and 26 when the load allows.

## Increment 2 plan 2026-12-04

PROPOSAL FOR ACTION - PLEASE REVIEW
1. Baseline first: run archive-index, index-resilience, index-duplicate-blockers, index-location, registry, positional-args, verify-all-spellings, mmwhlvn5-texts one file at a time on Node 22 and 26 (load under 40 for several readings). Record pass counts here.
2. Sweep: search better-sqlite3, THREEP_DEPS_DIR, .node-abi and loadSqlite across tests, scripts, launchers, build_tools.py, workflows, rules, skills and docs, one tldr search per language with -k 1000. Re-count the test files (55 is an old count). Classify each test file: env plumbing only / asserts deps-dir behaviour (rewrite or delete with a reason) / direct better-sqlite3 require (port).
3. Port consumers first, one shape per worker, pilot one file per shape and read its diff before the rest. Briefs anchor on exact text with stop-on-mismatch, never line numbers. One worker at a time. Commit after each file or batch.
4. Node floor: fetch official Node 22.x tarballs into /private/tmp, run the loader probe (import, FTS5, mode=rw URL open) on each, set find-node and engines from the measured result. npx node@X is not a measurement.
5. Remove last: check bin/lib/*.mjs and dist/*.mjs hold no better-sqlite3 string; then drop better-sqlite3 from package.json and the lockfile, the external entry at scripts/build-options.mjs:91 (external: ['better-sqlite3']; build.mjs:5 is a comment), set setup.config.json deps to null in the SAME commit (see (f)), ensure-dev-binding and the launcher THREEP_DEPS_DIR/.node-abi code; rebuild; check:bundles.
6. Run the CI-parity preflight alone on the changed files (cspell will likely flag errcode, DatabaseSync); fix; commit.
7. Increment 3 (setup mod) goes to the mods-expert-developer agent only.
Corrections 05:50 (from the review of 1a108f0): (a) only one test file uses THREEP_DEPS_DIR (tests/sqlite-data-dir.test.mjs); the old count of 55 is wrong for it. Size steps 2-3 from the sweep only. (b) scripts/build_tools.py exists (with tests/test_build_tools.py) but names none of the three strings: it has no externals entry; it reads the Node range from package.json engines.node (engine_range, form >=A[.x[.y]] <B), so step 4's engines change flows into it; re-run tests/test_build_tools.py after step 4. Step 5's list comes from the sweep; the non-test files that name better-sqlite3, THREEP_DEPS_DIR or node-abi include scripts/build.mjs, scripts/build-options.mjs, scripts/ensure-dev-binding.sh, scripts/find-node.sh, the bin launchers, package-lock.json, .github/workflows/ci.yml, setup.config.json, NOTICE and README.md. (c) Step 1 also runs rules-text.test.mjs (it calls an index module).
(d) hooks/plugin-setup: logic.ts is config-driven and names .node-abi only in a comment (line 18); its two tests (plugin-setup-io, plugin-setup-logic) use better-sqlite3 as fixture data. The real dependency list is setup.config.json. Superseded by (f) below. hooks/ was searched in typescript, javascript, json and bash; only the typescript hits above exist. Any change to hooks/ still goes to the mods-expert-developer agent.
(e) Step 4: verify each Node tarball against nodejs.org SHASUMS256.txt before running it, one directory per tarball under /private/tmp, total under 4 GB.
(f) 05:55, read hooks/plugin-setup/logic.ts depsDecision (lines 435-491): when the manifest (package.json) no longer lists a package that setup.config.json declares, it returns kind 'refused' with 'the setup config declares better-sqlite3, which package.json does not list; nothing was installed' on every session. With deps null it returns 'none'. So step 5 sets setup.config.json deps to null in the same commit that drops better-sqlite3 from package.json; that is a config edit, not mod code. Line 62 is narrowed: increment 3 keeps only the stamp and stale node_modules cleanup in users' data folders. scripts/build_tools.py checks Node MAJORS only (engine_range); no minor floor is enforced today anywhere (find-node.sh has NATIVE_MIN=22 and compares majors only); step 4 must add a minor comparison to find-node.sh, the bash launchers and the Windows node entry. Its deps folder holds only build libraries (esbuild, gray-matter, js-yaml) from scripts/build-deps/. Re-run tests/test_build_tools.py after step 4 and after step 5. Note: the old 55 counted better-sqlite3|THREEP_DEPS_DIR|loadSqlite together (line 63); only the THREEP_DEPS_DIR part is 1 file.
(g) 05:58, readers of setup.config.json deps: parseDeps (logic.ts:124-175) accepts null; depsDecision returns 'none' and unlockLine handles null. scripts/ has no reader (bash and javascript searched). But tests/plugin-setup-config.test.mjs reads CONFIG.deps.manifests, .packages, .node, .abiStamp, .lockStamp, .lock, .steps and ENTRY.nativeBinary; with deps null FOUR tests throw: the deps test (lines 51-55), the stamps test (76-90, incl. ENTRY.nativeBinary), the manifestStamp test (98) and the Node-range test (166). Step 5 rewrites all four in the same commit: deps test asserts deps is null and package.json has no dependencies; stamps and manifestStamp tests go (no stamps without deps); the Node-range test compares find-node.sh and bin/trddgrep.mjs with each other and with package.json engines instead of CONFIG.deps.node. The bin launchers' .node-abi reads go in the same step.
(h) 06:00: Python tests searched too: none read setup.config.json; tests/test_build_tools.py compares scripts/build-deps manifests with the root package.json devDependencies and lockfile, so check those two tests after step 5 drops @types/better-sqlite3. Ownership: setup.config.json is the plugin-setup mod's declarative config, so its deps-null edit is prepared by the mods-expert-developer agent and lands in the step-5 commit (line 62 stays narrowed on timing only, not on who edits). Increment 3's one-time cleanup of stale node_modules and stamps must allow for an older plugin copy on the same DATA dir that still runs scripts/ensure-deps.sh and would reinstall them (plugin-setup-config.test.mjs, WHY above the stamps test).
