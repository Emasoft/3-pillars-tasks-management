---
trdd-id: APENMDCM
title: pin the write verbs behaviour on a card with no frontmatter fence
column: backburner
status: tasked
created: 2026-11-05T03:36:02+0100
updated: 2026-11-05T03:36:02+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:02+0100
---

# pin the write verbs behaviour on a card with no frontmatter fence

Item 3 (staging list v4, 2026-11-04, spike). A card with no fence may not set parseError (INFERRED), so the guard would not fire. fix writes a new frontmatter (trdd-doctor.ts:2090-2093; sweep-read). promote and archive move such a file, then call undoMoveZone (trdd-store.ts:1085; sweep-read).

## Approval log

- 2026-11-05T03:36:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
