---
trdd-id: N7IYLXR1
title: rules and README tell agents to run bare tool names that PATH resolves to the ai-maestro copy
column: todo
status: tasked
created: 2026-11-18T20:49:35+0100
updated: 2026-11-18T20:49:35+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T20:49:35+0100
---

# rules and README tell agents to run bare tool names that PATH resolves to the ai-maestro copy

## Issue
Audit rows I1, I2, I4, I5 (report named on TRDD-QOTJU5XU). `rules/prrd-design-rules.md` (lines 14, 29, 34, 35, 83-85), `rules/references/prrd-design-rules-full.md` and the README (28 hits) give commands as a bare `prrdgrep`, `trddgrep` or `specgrep`. On this machine `~/.local/bin/trddgrep` is the ai-maestro launcher and comes first on PATH (TRDD-0NOVKVWW), so an agent that follows the rules runs another product. The installer already substitutes `{{3P_DATA_DIR}}` into the rules (`scripts/install-rules.mjs` 275) and installs shims in `<DATA>/bin`.
## Task
Make the installed rules name the tools by the absolute shim path (a new token such as `{{3P_BIN_DIR}}`), and make the README say how to call the plugin tools when another copy is on PATH. Changing PATH itself is the USER decision of TRDD-0NOVKVWW.
## Acceptance
- [ ] An installed rule names each tool by an absolute path inside this plugin data folder, and the installer test covers the new token.

## Approval log

- 2026-11-18T20:49:35+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
