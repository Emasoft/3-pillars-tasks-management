---
trdd-id: P0F9IGRW
title: Ship only src, build dist and the runtime libraries on the user machine
column: dev
status: tasked
created: 2026-11-28T05:14:07+0100
updated: 2026-11-28T05:14:07+0100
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

# Ship only src, build dist and the runtime libraries on the user machine

## Task

The plugin repo tracks dist/*.mjs, four esbuild bundles regenerated from src/. The marketplace installs the repo as it is, so the bundles ship beside their own source. The USER ruled that only unique content ships: src/ stays, dist/ leaves git and is built on the user machine at run time, together with the libraries npm can reinstall.

## USER ruling (verbatim, 2026-11-28)

"you must include the source code in src, but not any build artifact or library that can be reinstalled by the builder at runtime. only what is unique must be included, anything that can be regenerated must not be included and regenerated at runtime when needed. this is a universal rule for plugins. otherwise you will end shipping 20 GB of libs and targets intermediates for a 100Kb plugin.."

"the spelling is _localscope.md of course"

## Plan

1. Prototype the run-time build on a git archive export laid out as an installed plugin (plugins/cache/<mkt>/<plugin>/<ver>/) with an empty data dir: no node_modules above src/.
2. Move esbuild, gray-matter and js-yaml to dependencies; ensure-deps.sh builds the bundles after npm ci, under its lock, stamped by plugin version and src/.
3. One output location for the bundles; the bin launchers print one clear stderr line and exit 2 when the bundle is missing.
4. git rm --cached dist/*, ignore dist/; retire check-dist.mjs and the dist rebuild in publish.py do_bump; check kanbangrep-oracle.mjs.
5. Sweep README, rules/, skills/ and tests for text saying dist/ ships.

## Acceptance

- [ ] On the export: ensure-deps.sh, then bin/trddgrep --version and a board query, succeed.
- [ ] On the export with npm off PATH: the launcher fails with one clear line and exit 2.
- [ ] CPV strict on the export: RC-BUILD-OUTPUT-SHIPS-SOURCE is gone and no new finding appears.
- [ ] No tracked file under dist/; the full suite passes once on the final commit.

## Approval log

- 2026-11-28T05:14:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
