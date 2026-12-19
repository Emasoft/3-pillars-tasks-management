---
trdd-id: BBYHCPLX
title: edit title check misses some cards with a respelled title key
column: backburner
status: tasked
created: 2026-12-19T05:53:11+0100
updated: 2026-12-19T05:53:11+0100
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
approval-datetime: 2026-12-19T05:53:11+0100
---

# edit title check misses some cards with a respelled title key

A card whose header already spells the key another way (title with a space before the colon, or a quoted key) has no line starting title:, so edit's line checks skip it. The parsed type check refuses a change to a number or boolean there, but by reading the code not a plain title cut at a space-hash. Not probed. Also not checked: whether edit on an archived card can change a header title line (the archived branch of edit-guard.ts runs archivedCorrectionVerdict and guardHeader only). Related: TRDD-18WEQYQ4.

## Approval log

- 2026-12-19T05:53:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
