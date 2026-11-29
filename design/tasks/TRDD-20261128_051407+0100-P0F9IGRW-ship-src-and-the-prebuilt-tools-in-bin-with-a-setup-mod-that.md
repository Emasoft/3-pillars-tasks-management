---
trdd-id: P0F9IGRW
title: Ship src and the prebuilt tools in bin with a setup mod that builds only what is missing
column: dev
status: tasked
created: 2026-11-28T05:14:07+0100
updated: 2026-11-29T03:48:08+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-28T05:14:07+0100
implementation-commits: [0f08df3, 9447503, 8e79722, 0b871b8, da82ef7, 435d9d8, 0f1dc6f, 0ed3471, 41240f1, b22ef11, d4add8f]
---

# Ship src and the prebuilt tools in bin with a setup mod that builds only what is missing

## Task

The plugin repo tracks dist/*.mjs, four esbuild bundles regenerated from src/. The marketplace installs the repo as it is, so the bundles ship beside their own source. The USER ruled that only unique content ships: src/ stays. Superseded the same day by the later rulings below and Plan v2: prebuilt binaries for every platform ship tracked in bin/ (here bin/lib/<tool>.mjs), the build runs only when one is missing, and the reinstallable libraries never ship.

## USER ruling (verbatim, 2026-11-28)

"you must include the source code in src, but not any build artifact or library that can be reinstalled by the builder at runtime. only what is unique must be included, anything that can be regenerated must not be included and regenerated at runtime when needed. this is a universal rule for plugins. otherwise you will end shipping 20 GB of libs and targets intermediates for a 100Kb plugin.."

"the spelling is _localscope.md of course"
"remember: what is compiled from the src folder must end as a executable binary in the bin folder. Skills will look for binaries and tools in there."
Asked whether bin/ means an executable script with its bundle or a single-file binary, the USER answered (verbatim): "Either is fine".
"just ask the mods-expert-developer-agent to create a mod that will compile and setup everything (rules files copied in the .claude/rules/ folder, binaries downloaded into bin, .mjs into scripts, etc., libs in the CLAUDE_PLUGIN_DATA folder, etc.). But, and this is the most important point, if the binary is already provided for the current platform inside the bin folder of the plugin, YOU MUST NOT MAKE THE BUILD PROCEDURE RUN! No need to waste the user time compiling things that are already compiled and provided ready to use as binaries in the bin folder! Why wasting gigabytes of disk space to compile a rust binary when it is already included compiled in the plugin? of course each plugin must be multiplatform, so all binaries must be included for all platforms. But they should be already be there. The mod should only install extra dependencies not included in the tool binary. In no case the mod should waste time downloading libs or compiling things when the binaries are already present in the plugin. But if the user changes the source in src, or wants to recompile the binaries, the mod should allow that. Just add to each plugin a skill to rebuild the binaries for the current platform. Everything must be configured with a nice python script so the compiling will go well on every platform. Also a yaml should be provided in the .github folder to ensure the ci will also be able to build and test those bins on github. but the cov plugin agent should already have done that, since it is part of the canonical cpv publish pipelane. just check if everything is ok. if in doubt, send with sendmessage a message to the cpv plugin claude instance and ask."
Asked where the prebuilt .mjs bundles ship, the USER chose (verbatim): "bin/lib/<tool>.mjs (Recommended)".
The CPV session relayed an owner answer "Strip-dev (Recommended)" (no src/ in the shipped plugin). Asked here which applies to this plugin, the USER answered (verbatim): "Ship src/ in the plugin". So src/ ships beside bin/, and the rebuild skill builds from the shipped src/.
"the src folder must always be included, in case the user wants to rebuild the binaries shipped in the bin folder. but they must be the unique sources, not the libs or dependencies that can be redownloaded at build time."

## Plan (superseded 2026-11-28 by Plan v2 below)

1. Prototype the run-time build on a git archive export laid out as an installed plugin (plugins/cache/<mkt>/<plugin>/<ver>/) with an empty data dir: no node_modules above src/.
2. Move esbuild, gray-matter and js-yaml to dependencies; ensure-deps.sh installs them into the plugin data dir and builds the tools into bin/ after npm ci, under its lock, stamped by plugin version and src/.
3. The build writes each tool into bin/ as an executable; the USER left the form to the trial (executable script with its bundle, or a single-file binary). The tracked bash launchers move to src/bin/ as source, and bin/ holds only build output. Agent default, not a USER choice: a tool whose build is missing prints one stderr line and exits 2.
4. git rm --cached dist/* bin/*, ignore dist/ and bin/; retire check-dist.mjs and the dist rebuild in publish.py do_bump; check kanbangrep-oracle.mjs.
5. Sweep README, rules/, skills/ and tests for text saying dist/ ships.

## Acceptance (superseded 2026-11-28 by Acceptance v2 below)

- (superseded) On the export: ensure-deps.sh, then bin/trddgrep --version and a board query, succeed.
- (superseded) On the export with npm off PATH: the tool fails with one clear line and exit 2 (agent default; the USER may veto).
- (superseded) CPV strict on the export: RC-BUILD-OUTPUT-SHIPS-SOURCE is gone and no new finding appears.
- (superseded) No tracked file under dist/; the full suite passes once on the final commit.
- (superseded) On a fresh install: a skill calls trddgrep by bare name before the first SessionStart build and after it; both exit codes are recorded.

## Approval log

- 2026-11-28T05:14:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Plan v2

1. The prebuilt bundles move from dist/ to bin/lib/<tool>.mjs and stay tracked: they are the shipped binaries, and one copy serves every platform (USER choice). The bin/<tool> launchers stay tracked and exec bin/lib/<tool>.mjs. dist/ goes; every reference is swept (scripts, npm scripts, tests, publish.py, kanbangrep-oracle.mjs, ci.yml, docs).
2. One cross-platform python build script builds bin/lib/*.mjs for the current platform. It uses the method the trial measured: esbuild loaded by createRequire rooted at the deps dir, plus esbuild nodePaths. Build-only libraries are installed into CLAUDE_PLUGIN_DATA only when a build runs.
3. A generic setup mod, written by the mods-expert-developer agent, replaces the SessionStart scripts ensure-deps.sh and install-rules.sh. It reads a small declarative config: tools, the bin/ path per platform, the extra deps for CLAUDE_PLUGIN_DATA, and the rules files to copy. When bin/ holds the current platform binary it NEVER builds and never downloads build libraries. It only installs the extra deps the binary lacks (here better-sqlite3, on an ABI or lockfile change) and copies the rules. It builds only when a declared binary is missing. It runs no plugin code beyond the declared setup.
4. A skill rebuilds the binaries for the current platform through the python build script, for a user who changed src/ or wants to recompile.
5. CI builds the bundles with the python script on ubuntu, macOS and Windows, fails when the tracked bin/lib differs from the build, and runs the tests. It follows the CPV binary-release profile and bumps the pinned CPV ref.
6. Coordination: the CPV session will fold the setup mod into the canonical pipeline (owner request relayed 2026-11-28). It gets the mod file list and config schema once the mod works here. CPV reports that RC-BUILD-OUTPUT-SHIPS-SOURCE conflicts with shipping src/ beside bin/, and is raising that with the owner. Moving the bundle to bin/lib is not a fix for that finding.
7. For this plugin the USER choice of bin/lib/<tool>.mjs replaces the ".mjs into scripts" wording of the same message (2026-11-28).
8. Open: the bash launchers in bin/ do not run on plain Windows (no Git Bash or WSL). The Windows launcher form is asked of the CPV session; until it is settled, Windows support is unverified.
9. Open: the USER wrote "rules files copied in the .claude/rules/ folder"; install-rules.mjs today copies rules/*.md to <config dir>/rules/ (CLAUDE_CONFIG_DIR, else ~/.claude/rules). It also copies rules/references/*.md to <DATA>/rules-reference/ and writes a shim for each executable file in bin/ to <DATA>/bin/ (installShims, read 2026-11-28; bin/lib/ is a folder, so no shim). The setup mod must cover all three. Agent default: keep these destinations; the USER may say a project .claude/rules/ was meant.
10. The setup mod must also remove stale shims: installShims today deletes a <DATA>/bin shim whose tool left bin/ (unless a newer version wrote it), so no dead shim stays on PATH.
11. CPV layout run on a synthetic copy (5.28.0 and fix/5290, 2026-11-28): bin/lib bundles, 755 launchers, a setup mod and long lines fire nothing; bundled yaml.load( fires CRITICAL skillaudit DESERIALIZATION (CPV calls it a likely false positive, filed on its side) and new Function(/eval( fire MINOR SHELL_EXEC. For Windows, CPV recommends a #!/usr/bin/env node entry per tool that imports ./lib/<tool>.mjs (no finding), over .cmd shims (one WARNING); the bash launchers alone fail on plain Windows. release-binaries.yml has no add-only CPV command: generate it in a scratch dir only, never on this tree (it re-scaffolds plugin.json and hooks.json).
12. Windows entry (2026-11-28, CPV session answer from its fixture run on CPV 5.29.0): a node entry per tool beside the bash launcher drew no CPV finding, a .cmd shim drew a WARNING (not blocking), .ps1 was not tested. Decision: the Windows entry is a node file that compares process.versions.modules with <DATA>/.node-abi and, on a mismatch, spawns a Node it picks in 22-26 (argv list, no shell) or adds --no-index; no .cmd. release-binaries.yml has a Windows lane for compiled binaries only, so nothing there to match.
13. 2026-11-28 main agent: (a) Windows bare names come from the bash launchers under Git Bash, not from .cmd shims in <DATA>/bin, which no tool puts on PATH (manifest reference chapter.md:644: bin/ files are on the Bash tool PATH; hooks and native-toolset chapters: on Windows with Git Bash the Bash tool and shell-form hooks run through Git Bash, without it there is no Bash tool). (b) Increment 5 gate: check-mod.sh stops at its tsc step here (TRDD-1M3WZ65R; by the mods-tutorial-quickstart house conventions it type-checks with npx typescript@5), so the gate is npm run typecheck:hooks at 0 plus claude plugin test on a folder holding only the mod's own tests, until 1M3WZ65R is settled. (c) Distribution limit, for the USER: the same manifest line says claude.ai and Cowork do not install a plugin that has a top-level bin/ directory (also org sync, how-to-host-a-marketplace chapter.md:116); the USER ordered bin/, so Claude Code installs work and claude.ai/Cowork installs do not.
14. 2026-11-28 main agent, rulings on the 5b proposals (report reports_dev/mods-expert-developer-agent/20261128_150905+0100-p0f9-inc5b-round2.md, committed 435d9d8): ACCEPT 5, run the probed Node and its npm by absolute paths, because a live run showed both the mod and ensure-deps.sh stamp the ABI of a relative PATH Node 22 while npm, looked up from DATA, runs on Node 26, so Node 22 cannot load the module (ERR_DLOPEN_FAILED). ACCEPT 4, a refused look (bundle, check file, lock age) stops with a line, because the kit run showed that counting it as missing rebuilds or reinstalls at every session start with nothing fixed (fail fast). REJECT 1 (skip relative PATH entries): the PATH is the user's own, and the launchers and find-node.sh walk it the same way; no harm beyond the user's choice was shown. REJECT 2 (no build without the hook env): the agent's own evidence shows build_tools.py derives the same data dir for an installed copy. REJECT 3 (do not read THREEP_NODE_CANDIDATES): every Node picker of the plugin reads it; the mod keeps parity. KEEP the two lock differences (non-EEXIST mkdir failure stops at once; an unremovable stale lock stops instead of looping).
15. 2026-11-28 (main session): change A 0f1dc6f (proposals 4 and 5: absolute Node and npm paths; a refused look stops with a line). Change B 0ed3471 (increment 5c, the shims and rules I/O, not wired). Rulings on the B proposals: (1) a refused look at a shim baked root, a named DATA dir or inside normalized() stops with a line, never counts as gone; (2) a rules folder that cannot be listed, other than missing, is an error line; (3) the token-less lock break of install-rules.mjs is accepted until 5d retires it. HARD GATE: change C (rulings 1 and 2, the refusal record, the dangling-link check, the A and test-review follow-ups) is committed before 5d wires the mod, because B as committed can remove a valid shim on a host refusal.
16. 2026-11-28 (main session): increment 6 committed as 41240f1 (Bundles matrix on ubuntu, macOS and Windows feeding the required Test context; LF pinned for bin/ and every build input; CPV pin v5.30.0). Change C committed as b22ef11, so the hard gate of item 15 is met: a refused look never counts as gone. Rulings: a path that rejects with ENOTDIR stops; refusals found before a stop partway through the rules are shown at the next start. 5d (wiring, switches G58.1, debug log G59.1, retiring ensure-deps.sh and install-rules.sh, io tests into hooks/tests) handed to the mods-expert-developer agent.
17. 2026-11-28 (main session), after the 5d commit: TRDD-V77D8U7G line 61 (refused, frozen) states that scripts/ensure-deps.sh copies the manifests, and 5d moves that script out of scripts/. Re-check then that the deps step of hooks/plugin-setup still copies only package.json and package-lock.json into DATA and runs npm ci --omit=dev there, and append a dated pointer to the deps function in the Approval log of V77D8U7G (the one section a terminal card may gain). I2UILG91 was cancelled too early (e4b4535): it judged the state after 5d before 5d landed, and it was minted without checking that its target card is terminal. Before minting a card that edits another card, read that card's column first.
18. 2026-11-28 (main session): 5d committed as d4add8f under ruling option 1 (non-interactive sessions await the setup, interactive ones run it on a timer). The four retired files are untracked, kept in scripts_dev/ and tests_dev/. Item 17 done: the V77D8U7G Approval log names the deps function, checked against setup.config.json (two manifests, npm ci --omit=dev). Follow-ups minted: MHNCNW1W (raw masked-path row), KG4HBYTK (rules lock stale age under a live holder), WSHCK9GS (abiStamp checked against the launchers), plus ZIJRB96K, F4POR8CA, XA9KN265 from the 5d sweep. Next: increment 7 (HDBB2NNO mod-test gate), then the final CPV strict run on v5.30.0, the full suite once, and the publish.

## Acceptance v2

- [x] bin/lib holds the four tracked bundles; no tracked file under dist/; no reference to dist/ remains outside design/ history.
- [ ] On a git archive export laid out as an installed plugin, with the bundles present: session start runs no build, and no esbuild lands in CLAUDE_PLUGIN_DATA. Only better-sqlite3 is installed, and trddgrep --version plus a board query succeed by bare name.
- [ ] On the same export with one bundle removed: the setup mod builds it, and the query then succeeds.
- [ ] The rebuild skill rebuilds after a src/ change on this platform, and the CI freshness check passes on the result.
- [x] CI builds and checks the bundles on ubuntu, macOS and Windows.
- [x] CPV strict shows no MAJOR finding, or the owner has ruled on RC-BUILD-OUTPUT-SHIPS-SOURCE.
- [ ] The full suite passes once on the final commit.
- [ ] On Windows with Git Bash, each tool runs by bare name through its bash launcher in bin/ (the Bash tool PATH holds bin/); on Windows without Git Bash, where Claude Code registers no Bash tool, each runs as `node <root>/bin/<tool>.mjs` (the node entry), and the setup mod, a hooks module, installs better-sqlite3 there too. Reworded 2026-11-28 by the main agent from 'On Windows: each tool runs by bare name through the launcher form agreed with CPV.': mods-doc-plugin-manifest-reference chapter.md:644 puts only bin/ on the Bash tool PATH, so no shim form gives a bare name without the Bash tool.
- [ ] CI runs `python3 scripts/build_tools.py --check` with an empty deps folder on ubuntu, macOS and Windows, each a required check (not advisory): the byte match is measured on macOS only so far (main agent re-ran it 2026-11-28 with an empty scratch deps folder: npm ci added 12 packages, bin/lib/ up to date, 4 bundles, 1271479 bytes, exit 0).

## Notes

2026-11-29 main agent: v0.2.3 (3e7ba5ad) CI ran the Bundles job green on ubuntu, macOS and Windows, and CPV strict shows no MAJOR finding; the other acceptance boxes were not re-checked in this session, so the card stays in dev.
2026-11-29 main agent: its dependent publish card TRDD-P3A58658 was closed (complete) while this card, its npt, is still in dev; the order was broken. This card's open boxes (installed-export runs, Windows without Git Bash, the empty-deps CI check) still need checking before it closes.
2026-11-29 main agent: ticked boxes 1, 5, 6, 7. (1) git ls-files bin/lib lists the four bundles, dist/ tracks 0 files, and git grep outside design/ and CHANGELOG finds dist/ only in a historical .ubsignore comment. (5) CI on 3e7ba5a ran the Bundles job (python scripts/build_tools.py --check on a fresh runner) green on ubuntu, macOS and Windows. (6) CPV v5.32.1 strict: MAJOR=0. (7) the publish gate ran the full suite (76 passed) on 04c0f06, the tree just before the v0.2.3 bump, and CI's full test matrix is green on 3e7ba5a. Still open: (2)(3) the installed-export session-start runs, (4) the rebuild skill after a src/ change, (8) Windows bare-name and node-entry runs (no Windows machine here; CI Windows covers the bundle build only), (9) the Bundles check is not yet a REQUIRED check: Emasoft/3-pillars-tasks-management has no branch ruleset (gh api rulesets is empty, main is unprotected). Applying one (publish.py --install-branch-rules, cpv-setup-branch-rules) changes the public repo and is left for the USER to approve.
2026-11-29 main agent, qualifies the box ticks above: (1) a whole-word sweep, git grep -nwE dist outside design/ and CHANGELOG, finds only a historical .ubsignore comment, a historical check-dist comment in scripts/check-bundles.mjs, the generic skip-set names in publish.py G2e/G2f and the requires-dist key in uv.lock; no live reference to a dist folder. (7) is met on the release commit 3e7ba5a; later commits (c704ef7 onward) change scripts/publish.py and cards only, and the full suite has not run on HEAD since; the next release's gate runs it again.
2026-11-29 main agent: box 7 unticked again: its 'final commit' is only known when this card closes, so the full suite runs again on the closing commit. Box 1's sweep extended to design/specs and design/requirements: the draft spec design/specs/kanbangrep/cross-corpus.md:31 said 'the dist bundle', now reworded to 'the bin/lib bundle (formerly dist/)'; the other hits are dated proposal files under design/specs/proposals, kept as history.
