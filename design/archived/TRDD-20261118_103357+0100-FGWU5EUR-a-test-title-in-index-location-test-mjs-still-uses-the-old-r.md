---
trdd-id: FGWU5EUR
title: A test title in index-location.test.mjs still uses the old rung wording
column: complete
status: archived
created: 2026-11-18T10:33:57+0100
updated: 2026-11-19T22:08:00+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:57+0100
implementation-commits: [64f3a58, 3f7001c]
---

# A test title in index-location.test.mjs still uses the old rung wording

## Issue

Reported on 2026-11-18 by the harness review of a worker (TRDD-QOTJU5XU): `tests/index-location.test.mjs` near line 289 titles a test "is classed USER on userDesignRoot() rung ..." with the rung letter of the time when the janitor rung existed. A comment committed in b633b5c cites that title. The file was not opened by the main session or by the worker.
More of the same, found 2026-11-18 after TRDD-VMXPVKTL renumbered the rule: `tests/prrd-init.test.mjs` line 479 calls the default root rung (c), and `tests/registry.test.mjs` lines 219-220 name a rung (b) for the janitor folder (by the TRDD-VMXPVKTL worker report; not opened by the main session).

## Task

Read the test, rename it to the wording that holds now, and correct the citing comment in `tests/index-location-gaps.test.mjs`.

## Acceptance

- [x] No test title or comment names a rung letter that no longer exists.

## Approval log

- 2026-11-18T10:33:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:36:23+0100 — column → dev by main-agent@3-pillars-tasks-management. three of four files fixed in 64f3a58; prrd-init.test.mjs:488 waits on TRDD-4ITW1FQL
- 2026-11-19T22:07:59+0100 — column → testing by main-agent@3-pillars-tasks-management. last test message fixed in 3f7001c; the other three files were fixed in 64f3a58
- 2026-11-19T22:08:00+0100 — column → ai_review by main-agent@3-pillars-tasks-management. prrd-init.test.mjs alone 48/48 by the worker report; the other files 19/19, 25/25 and 12/12 in 64f3a58
- 2026-11-19T22:08:00+0100 — COMPLETE by main-agent@3-pillars-tasks-management. main session read the 3f7001c test diff; the worker grep of rung letters in tests finds one comment with no letter.

## Results (2026-11-19)

64f3a58: index-location, index-location-gaps and registry tests name the arms by what the fixture holds (no janitor DATA design folder, or one present); each file alone 19/19, 25/25, 12/12 by the worker report (reports_dev/fast-worker/fgwu/20261119_213413+0100-report.md); diff read by the main session. Still open: tests/prrd-init.test.mjs:488 'precondition: rung (c), the DD6 root', held while TRDD-4ITW1FQL edits that file. Stale src comments in src/lib/pillar/kinds.ts 482, 513, 514 belong to TRDD-ESDHYA2R. The loop variable rung in index-location.test.mjs 288-289 is a code name, kept.
