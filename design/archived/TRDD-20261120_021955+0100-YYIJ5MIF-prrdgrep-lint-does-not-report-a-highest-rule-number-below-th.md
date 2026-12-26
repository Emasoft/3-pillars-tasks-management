---
trdd-id: YYIJ5MIF
title: prrdgrep lint does not report a highest-rule-number below the highest declared rule number
column: complete
status: archived
created: 2026-11-20T02:19:55+0100
updated: 2026-12-26T06:55:53+0100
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
approval-datetime: 2026-11-20T02:19:55+0100
npt: [8ATC3ZGW]
derived-trdds: [TRDD-8ATC3ZGW]
depends-on: [TRDD-8ATC3ZGW]
blocked-by: []
implementation-commits: [cb32da3f, 72105d8d, 35f79b28]
---

# prrdgrep lint does not report a highest-rule-number below the highest declared rule number

## Issue
design/requirements/PRRD.md at HEAD 36487d1 carries highest-rule-number: 62 while the rules S63-S65 exist (written by hand, commit e56aea4). add takes one past the larger of the two, so no number is reused, but nothing reports that the record is below the highest declared number: the record is meant to keep the highest number ever declared. Found 2026-11-20 by the main agent while preparing TRDD-RJS52J9V increment 3.
## Task
Make prrdgrep lint report a highest-rule-number lower than the highest rule number the PRRD declares, with a test.
## Acceptance
- [x] prrdgrep lint reports a PRRD whose highest-rule-number is below its highest declared rule number, and a test pins it.

## Notes

- 2026-12-26: lint reports it and names init --upgrade. It is no finding of the shared check, because the validation of a TRDD would then refuse the PRRD as malformed.

## Approval log

- 2026-11-20T02:19:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T06:55:53+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
