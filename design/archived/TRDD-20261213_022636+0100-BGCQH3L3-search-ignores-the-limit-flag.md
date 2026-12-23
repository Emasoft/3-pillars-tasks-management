---
trdd-id: BGCQH3L3
title: search ignores the limit flag
column: complete
status: archived
created: 2026-12-13T02:26:36+0100
updated: 2026-12-20T12:40:39+0100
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
approval-datetime: 2026-12-13T02:26:36+0100
implementation-commits: [9b7bdae]
---

# search ignores the limit flag

Measured 2026-12-13 on this branch: a search with --limit 0 and with --limit 3 print the same 31 lines, so the cap is not honoured. First seen on TRDD-20HF9816. GitHub issue filed separately.

## Acceptance

- [x] search --limit N caps the rows (--limit 1 prints one row, --limit 0 prints all, the default stays 25), held by tests/search-limit.test.mjs, which passed in full run 3 on 2026-12-20. Checklist added 2026-12-20 by the main agent: the card had none.

## Approval log

- 2026-12-13T02:26:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-13T03:23:48+0100 — column → dev. a worker is implementing the fix for GitHub issue 60; moved straight from backburner.
- 2026-12-13T05:32:06+0100 — column → testing. implemented and single test files pass; full suite runs before the push.
- 2026-12-20T12:40:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. limit honoured, held by search-limit.test.mjs, which passed in full run 3; checklist added.
