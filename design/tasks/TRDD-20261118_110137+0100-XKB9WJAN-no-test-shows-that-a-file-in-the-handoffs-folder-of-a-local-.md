---
trdd-id: XKB9WJAN
title: No test shows that a file in the handoffs folder of a LOCAL or USER design root is not read as a TRDD
column: backburner
status: tasked
created: 2026-11-18T11:01:37+0100
updated: 2026-11-18T11:01:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:01:37+0100
---

# No test shows that a file in the handoffs folder of a LOCAL or USER design root is not read as a TRDD

## Issue

Left open by the change of TRDD-X07RDUFF (2026-11-18). `tests/handoffs-folder.test.mjs` runs the tool on a PROJECT root only (`--design-dir <temp>/proj/design`). The rule therefore says "in a PROJECT design root the board, a search, lint, validate and show never read a file there as a TRDD", and the reference says the LOCAL and USER roots are not tested. Step 1 of the rule gives all three roots the same folders, `handoffs/` included, so the same must hold there. Also not exercised: `why`, `roots`, `unblocks`, `fix`, `index-verify`, and an index rebuilt after a schema change.

## Task

Add the cases: a TRDD-shaped file in `<LOCAL root>/handoffs/` and in `<USER root>/handoffs/` (through `PILLARS_USER_DESIGN_DIR`), with a command that reads every root; and the verbs not exercised. When all pass, drop the words "in a PROJECT design root" from the rule, the reference and the changelog bullet.

## Acceptance

- [ ] A test covers the LOCAL and the USER root and each read verb; the rule sentence claims exactly what the tests prove.

## Approval log

- 2026-11-18T11:01:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
