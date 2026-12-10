---
trdd-id: 7V7UDHSD
title: set eht or npt can claim an already archived card and leave DERIVED-FLAG-MISSING open for good
column: backburner
status: tasked
created: 2026-12-10T09:28:54+0100
updated: 2026-12-10T09:28:54+0100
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

## Approval log

- 2026-12-10T09:28:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
