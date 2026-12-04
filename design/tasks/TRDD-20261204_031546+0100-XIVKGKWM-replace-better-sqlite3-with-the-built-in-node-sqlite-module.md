---
trdd-id: XIVKGKWM
title: Replace better-sqlite3 with the built-in node sqlite module
column: backburner
status: tasked
created: 2026-12-04T03:15:46+0100
updated: 2026-12-04T03:15:46+0100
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
