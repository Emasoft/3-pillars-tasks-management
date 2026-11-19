---
trdd-id: 2OKXDKWB
title: Comments in passing installer tests still describe the removed janitor gate
column: complete
status: archived
created: 2026-11-18T10:33:47+0100
updated: 2026-11-19T21:37:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:47+0100
implementation-commits: [aad684b]
---

# Comments in passing installer tests still describe the removed janitor gate

## Issue

Met on 2026-11-18 (commit b633b5c, TRDD-QOTJU5XU). By the worker's report and the diff context read by the main session: in `tests/installer.test.mjs` the header comment ("rewrite war with the 3.8.x janitor"), the comment of `mkHome` ("so the janitor gate is open"), the comment over `writeCfg` and one comment above a later test still describe a gate the installer no longer has. The brief of the rewrite barred touching passing tests, so they were left.

## Task

Reword each comment to what the code does now.

## Acceptance

- [x] No comment of the file describes a gate, a presence test or a harness skip as existing.

## Approval log

- 2026-11-18T10:33:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:37:21+0100 — column → dev by main-agent@3-pillars-tasks-management. comment fix aad684b, file 28/28, diff read by the main agent
- 2026-11-19T21:37:22+0100 — column → testing by main-agent@3-pillars-tasks-management. comment fix aad684b, file 28/28, diff read by the main agent
- 2026-11-19T21:37:22+0100 — column → ai_review by main-agent@3-pillars-tasks-management. comment fix aad684b, file 28/28, diff read by the main agent
- 2026-11-19T21:37:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. comment fix aad684b, file 28/28, diff read by the main agent.

## Result (2026-11-19)

aad684b: the four comments (header, config-dir fixture, mkHome, alternating installs) now say what the installer does; the main session checked the config-dir claim against scripts/install-rules.mjs:4 and :79-83 (CLAUDE_CONFIG_DIR, else ~/.claude). File alone 28/28 by the worker report (reports_dev/fast-worker/2okx/20261119_213626+0100-report.md). Code names left (helper setJanitor, the known-janitor-bodies.json fixture copy at line 34, the known-bodies title and message near 356 and 365) are carried to TRDD-6EM6C0EH.
