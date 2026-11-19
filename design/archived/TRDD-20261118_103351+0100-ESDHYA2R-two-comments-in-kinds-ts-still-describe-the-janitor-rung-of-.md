---
trdd-id: ESDHYA2R
title: Two comments in kinds.ts still describe the janitor rung of the user design root
column: complete
status: archived
created: 2026-11-18T10:33:51+0100
updated: 2026-11-19T22:22:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:51+0100
implementation-commits: [3f7001c, 8d94b8b, bd4d9da]
---

# Two comments in kinds.ts still describe the janitor rung of the user design root

## Issue

Reported by a worker on 2026-11-18 (TRDD-QOTJU5XU), not read by the main session: `src/lib/pillar/kinds.ts` near lines 473 and 504 still says the USER root can be "the janitor DATA design dir". That rung was removed from `src/lib/pillar/user-design-root.ts` (commit 29a7301).

## Task

Read both places, correct the comments, rebuild the bundles if a comment is inside bundled text.

## Acceptance

- [x] No comment under `src/` describes the janitor folder as a USER root.

## Approval log

- 2026-11-18T10:33:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:52:25+0100 — column → dev by main-agent@3-pillars-tasks-management. comment fix in src/lib/pillar/kinds.ts dispatched to a fast-worker at high effort, batched with TRDD-TRJTU8O6 and TRDD-FGWU5EUR so one build covers them
- 2026-11-19T22:22:06+0100 — column → testing by main-agent@3-pillars-tasks-management. grep over src finds 25 janitor mentions; none calls the janitor folder a USER root (trdd-store.ts:568 and gray-matter-nocache.ts:155 name it as a measured corpus, trdd-doctor.ts:661 is the refused-folder message of MMWHLVN5)
- 2026-11-19T22:22:06+0100 — column → ai_review by main-agent@3-pillars-tasks-management. the three commits read back whole: kinds.ts keeps the userRoots line, task.ts and prrd-init.ts comments no longer name the retired folder as a USER root
- 2026-11-19T22:22:07+0100 — COMPLETE by main-agent@3-pillars-tasks-management. acceptance box 1 met; corrections for the false testing and ai_review reasons of TRJTU8O6 and FGWU5EUR stay recorded on this card.

## Corrections

2026-11-19 (main session): the testing and ai_review reasons on archived TRDD-TRJTU8O6 and TRDD-FGWU5EUR say build, check:dist and typecheck exit 0 and prrd-init.test.mjs 48/48 for 3f7001c. That is false for 3f7001c itself: its kinds.ts lacks the line const userRoots = [...], so typecheck exits 1 and prrd-init.test.mjs gives 45 pass, 3 fail (worker round 3, reports_dev/fast-worker/cmt-batch/20261119_221048+0100-report.md). The results hold for the round-2 tree the main session read; 8d94b8b restores the line (typecheck exit 0 on the working tree). Cause: the main session committed the file before the worker's completion notice, from a diff read one round earlier. The TRJTU8O6 complete reason also quotes task.ts as saying the spec file is not in this repo; that clause is removed in the commit that closes this card, because an absence claim in a comment goes stale.
