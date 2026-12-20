---
trdd-id: URQRFLRO
title: probe the multi-step damaged-card routes that TRDD-FI3PE57R left unprobed
column: todo
status: tasked
created: 2026-12-20T13:42:39+0100
updated: 2026-12-20T13:42:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-20T13:42:39+0100
---

# probe the multi-step damaged-card routes that TRDD-FI3PE57R left unprobed

Remainder of TRDD-FI3PE57R, closed after one real two-step route (repair the broken line, then flip approved: refused at the flip). The four attack first steps hit approved directly, so they show one-step refusal only, and step 2 of the indent and quote attacks never ran (probe fault: the line number was empty, so those two exit codes come from the probe, not the guard). Unprobed: a first step that does not touch approved (a different guarded key, the fence, the broken line altered in a way the guard accepts) followed by a second step; three-step routes; other guarded keys (approval-judge, mandate); a damaged card whose break is a bad fence. The probes were also not byte-compared per card, only the approved line was read back. Do it with exit codes captured, tldr reads of the cards, and a byte comparison before and after.

## Approval log

- 2026-12-20T13:42:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:42:40+0100 — column → todo by main-agent@3-pillars-tasks-management. open remainder of FI3PE57R.
