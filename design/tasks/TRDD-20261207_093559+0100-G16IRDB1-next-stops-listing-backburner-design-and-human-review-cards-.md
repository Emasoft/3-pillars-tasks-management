---
trdd-id: G16IRDB1
title: next stops listing backburner design and human_review cards as ready
column: backburner
status: tasked
created: 2026-12-07T09:35:59+0100
updated: 2026-12-07T10:00:24+0100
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
approval-datetime: 2026-12-07T09:35:59+0100
npt: []
relevant-rules: [81, 82, 83, 84]
---

# next stops listing backburner design and human_review cards as ready

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. WORKING_COLUMNS (src/lib/trdd-vocabulary.ts:331) includes backburner, design and human_review, so parked and human-review cards appear as workable.

## Notes

- Main agent 2026-12-07: WORKING_COLUMNS (src/lib/trdd-vocabulary.ts:331) means OPEN and is also used for zones (:387) and doctor checks (src/lib/trdd-doctor.ts:1818), so the fix belongs in the ready filter of readyQueueFrom (src/lib/trdd-doctor.ts:2003), not in WORKING_COLUMNS. Whether human_review cards stay listed for an agent that may review in the owner place is a design choice to settle before dev.
## Approval log

- 2026-12-07T09:35:59+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
