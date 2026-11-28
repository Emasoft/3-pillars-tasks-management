---
trdd-id: P0F9IGRW
title: Ship only src and build the tools into bin on the user machine
column: dev
status: tasked
created: 2026-11-28T05:14:07+0100
updated: 2026-11-28T05:23:23+0100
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
---

# Ship only src and build the tools into bin on the user machine

## Task

The plugin repo tracks dist/*.mjs, four esbuild bundles regenerated from src/. The marketplace installs the repo as it is, so the bundles ship beside their own source. The USER ruled that only unique content ships: src/ stays; the build output leaves git and is built on the user machine at run time into bin/, together with the libraries npm can reinstall.

## USER ruling (verbatim, 2026-11-28)

"you must include the source code in src, but not any build artifact or library that can be reinstalled by the builder at runtime. only what is unique must be included, anything that can be regenerated must not be included and regenerated at runtime when needed. this is a universal rule for plugins. otherwise you will end shipping 20 GB of libs and targets intermediates for a 100Kb plugin.."

"the spelling is _localscope.md of course"
"remember: what is compiled from the src folder must end as a executable binary in the bin folder. Skills will look for binaries and tools in there."
Asked whether bin/ means an executable script with its bundle or a single-file binary, the USER answered (verbatim): "Either is fine".

## Plan

1. Prototype the run-time build on a git archive export laid out as an installed plugin (plugins/cache/<mkt>/<plugin>/<ver>/) with an empty data dir: no node_modules above src/.
2. Move esbuild, gray-matter and js-yaml to dependencies; ensure-deps.sh installs them into the plugin data dir and builds the tools into bin/ after npm ci, under its lock, stamped by plugin version and src/.
3. The build writes each tool into bin/ as an executable; the USER left the form to the trial (executable script with its bundle, or a single-file binary). The tracked bash launchers move to src/bin/ as source, and bin/ holds only build output. Agent default, not a USER choice: a tool whose build is missing prints one stderr line and exits 2.
4. git rm --cached dist/* bin/*, ignore dist/ and bin/; retire check-dist.mjs and the dist rebuild in publish.py do_bump; check kanbangrep-oracle.mjs.
5. Sweep README, rules/, skills/ and tests for text saying dist/ ships.

## Acceptance

- [ ] On the export: ensure-deps.sh, then bin/trddgrep --version and a board query, succeed.
- [ ] On the export with npm off PATH: the tool fails with one clear line and exit 2 (agent default; the USER may veto).
- [ ] CPV strict on the export: RC-BUILD-OUTPUT-SHIPS-SOURCE is gone and no new finding appears.
- [ ] No tracked file under dist/; the full suite passes once on the final commit.
- [ ] On a fresh install: a skill calls trddgrep by bare name before the first SessionStart build and after it; both exit codes are recorded.

## Approval log

- 2026-11-28T05:14:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
