---
trdd-id: JFD6K4RP
title: move refuses dev plan and dispatch while an npt card is still open
column: backburner
status: tasked
created: 2026-12-07T09:35:55+0100
updated: 2026-12-07T09:36:16+0100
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
approval-datetime: 2026-12-07T09:35:55+0100
npt: []
relevant-rules: [66, 81, 82, 83, 84]
---

# move refuses dev plan and dispatch while an npt card is still open

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. ORDER-NPT-VIOLATED fires only past dev (src/lib/trdd-doctor.ts:1591 PAST_DEV), and move gates npt only for completion columns (src/lib/trdd-store.ts completionGateRefusal :1522). Verified on a scratch corpus: move to dev and to testing both succeed with an open npt. Fix: refuse a move into dispatch, dev or later while any npt is not terminal, and lint the same from dispatch on.

## Approval log

- 2026-12-07T09:35:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
