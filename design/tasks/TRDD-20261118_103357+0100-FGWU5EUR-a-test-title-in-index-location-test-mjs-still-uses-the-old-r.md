---
trdd-id: FGWU5EUR
title: A test title in index-location.test.mjs still uses the old rung wording
column: backburner
status: tasked
created: 2026-11-18T10:33:57+0100
updated: 2026-11-18T21:03:23+0100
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
---

# A test title in index-location.test.mjs still uses the old rung wording

## Issue

Reported on 2026-11-18 by the harness review of a worker (TRDD-QOTJU5XU): `tests/index-location.test.mjs` near line 289 titles a test "is classed USER on userDesignRoot() rung ..." with the rung letter of the time when the janitor rung existed. A comment committed in b633b5c cites that title. The file was not opened by the main session or by the worker.
More of the same, found 2026-11-18 after TRDD-VMXPVKTL renumbered the rule: `tests/prrd-init.test.mjs` line 479 calls the default root rung (c), and `tests/registry.test.mjs` lines 219-220 name a rung (b) for the janitor folder (by the TRDD-VMXPVKTL worker report; not opened by the main session).

## Task

Read the test, rename it to the wording that holds now, and correct the citing comment in `tests/index-location-gaps.test.mjs`.

## Acceptance

- [ ] No test title or comment names a rung letter that no longer exists.

## Approval log

- 2026-11-18T10:33:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
