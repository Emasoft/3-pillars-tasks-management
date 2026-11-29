---
trdd-id: TC6JUP7D
title: Claude Code installs all npm packages of the plugin into its cache, dev tools included
column: todo
status: tasked
created: 2026-11-29T03:54:29+0100
updated: 2026-11-29T03:54:29+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T03:54:29+0100
---

# Claude Code installs all npm packages of the plugin into its cache, dev tools included

## Task

On 2026-11-29 claude plugin install 3-pillars-tasks-management@emasoft-plugins (v0.2.3, scope local) put a 71 MB node_modules into the cache copy (~/.claude/plugins/cache/emasoft-plugins/3-pillars-tasks-management/0.2.3/node_modules), holding the devDependencies eslint, typescript, esbuild, gray-matter and js-yaml as well as better-sqlite3. By the Claude Code docs (plugins/loading.md, Node.js package dependencies), Claude Code runs this install whenever the plugin root holds package.json plus a supported lockfile; it uses --ignore-scripts, so better-sqlite3's native module is not built there, and it cannot be turned off. That conflicts with the USER ruling on TRDD-P0F9IGRW that reinstallable libraries are not shipped and live in CLAUDE_PLUGIN_DATA, which the setup mod already fills. Decide how the root manifests stop triggering it (for example moving the dev manifests out of the plugin root, as scripts/build-deps/ already does for the build), without breaking npm test, CI and the setup mod's deps step.

## Acceptance

- [ ] A fresh claude plugin install of the next release leaves no node_modules in the cache copy, or only runtime packages, and the setup mod still installs better-sqlite3 into CLAUDE_PLUGIN_DATA
- [ ] npm test, the CI matrix and publish.py --gate still pass

## Approval log

- 2026-11-29T03:54:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
