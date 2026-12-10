---
trdd-id: 7V7UDHSD
title: set eht or npt can claim an already archived card and leave DERIVED-FLAG-MISSING open for good
column: human_review
status: tasked
created: 2026-12-10T09:28:54+0100
updated: 2026-12-10T17:01:14+0100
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
approval-datetime: 2026-12-10T09:28:54+0100
---

# set eht or npt can claim an already archived card and leave DERIVED-FLAG-MISSING open for good

Found by a harness review and reproduced 2026-12-10 on a scratch corpus under /tmp: child B with parent-trdd A is moved to cancelled, then set A eht [B] succeeds, and validate exits 1 with DERIVED-FLAG-MISSING on the archived B, which no verb may repair. The gate of commit 2b9cf95 (TRDD-Y033P6CY, issue 48) covers only the other order, claim first and archive second. Likely fix: refuse set, edit and new when they add to eht or npt an archived card that lacks derived true and whose parent-trdd names the claiming card. Hold it with a single test file.

## Notes

- 2026-12-10 main agent: a third path reproduced on a scratch corpus under /tmp. Child X claimed in eht by P1 and P2, parent-trdd P1, is archived (allowed, validate shows only WARN GRAPH-TWO-PARENTS). Then set P2 eht [] succeeds and validate exits 1 with DERIVED-FLAG-MISSING on the archived X. Dropping that claim is the correct repair of two parents, so it must not be gated. A write-side gate therefore narrows the hole but cannot close it. Also: new cannot cause this (a fresh id is not named by any archived child's parent-trdd), so drop new from the scope. A gate on set and edit would also forbid recording a true lineage fact on the parent.
- 2026-12-10 main agent, OWNER decision needed. Recommended: option (c) of issue 48 as a downgrade, report DERIVED-FLAG-MISSING as WARN on an archived card. validate then exits 0 (without --strict), the fact stays visible, no archived card is written, and all three paths are covered with no new gate. It relaxes one lint severity, so it is not done without the owner. Option (b), fix writes derived true into the archived card, changes frozen history.

## Approval log

- 2026-12-10T09:28:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-10T17:01:14+0100 — column → human_review. owner must choose how an archived card with DERIVED-FLAG-MISSING is treated; recommendation is a WARN downgrade.
