---
trdd-id: QLJWGO0V
title: lint reports an archived TRDD as unclaimed after its parent dropped it, and nobody can clear that
column: complete
status: archived
created: 2026-12-23T18:20:22+0100
updated: 2026-12-24T21:56:52+0100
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
approval-datetime: 2026-12-23T18:20:22+0100
---

# lint reports an archived TRDD as unclaimed after its parent dropped it, and nobody can clear that

## Problem

Run on 2026-12-23. A derived TRDD was archived without being completed. Lint tells the parent to drop it (GRAPH-BLOCKED-BY-DEFINITIVE), and the parent does. From then on lint reports GRAPH-UNCLAIMED for the archived one, which nobody can edit. The build from before this day does the same.

## Acceptance

- [x] an archived TRDD that was not completed is not reported as unclaimed; an open one, and an archived one that was completed, still are
- [x] a test that failed before holds it

## Evidence

- 2026-12-23: one predicate, `isArchivedUndelivered` in src/lib/trdd-vocabulary.ts, for set, lint and the graph check. tests/derived-lists.test.mjs: after the parent dropped an archived child that was never completed, lint has no finding; without the change it reports GRAPH-UNCLAIMED. A second test holds that an open, a finished and an archived completed one are still reported.
- 2026-12-24: released in 0.3.0. The full suite with its tests passed twice in the publish run of 0.3.0, and the push went through.

## Approval log

- 2026-12-23T18:20:22+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:56:46+0100 — column → ai_review. The work was done before the release; the evidence was read again by the main agent.
- 2026-12-24T21:56:52+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
