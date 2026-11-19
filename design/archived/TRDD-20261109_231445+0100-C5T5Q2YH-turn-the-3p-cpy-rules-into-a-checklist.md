---
trdd-id: C5T5Q2YH
title: Turn the 3P-CPY rules into a checklist
column: complete
status: archived
created: 2026-11-09T23:14:45+0100
updated: 2026-11-19T19:04:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:45+0100
labels: [kanbangrep, kgrep-e1]
implementation-commits: [00764c1]
---

# Turn the 3P-CPY rules into a checklist

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K06, npt derived: Turn the 3P-CPY rules into a checklist.
## Done when
- [x] Turn the 3P-CPY rules into a checklist

## Approval log

- 2026-11-09T23:14:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T18:54:34+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. dispatched by the main agent to subagent, haiku medium
- 2026-11-19T18:54:54+0100 — column → testing by main-agent@3-pillars-tasks-management. 6 boxes met; checklist file written, 3P-CPY-05 ambiguity noted
- 2026-11-19T19:04:36+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main-agent review: diff and Results read, acceptance box met by 00764c1
- 2026-11-19T19:04:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. implemented in 00764c1; acceptance met.

## Results (2026-11-19)

Wrote design/specs/kanbangrep/3p-cpy-checklist.md: 6 rules (3P-CPY-01 to 3P-CPY-06), found by grep -n 3P-CPY on design/specs/proposals/20261023-3-pillars-multiscope-workgroup-revision-plan.md (matches at lines 141, 208-228, 327, 336; rule definitions at 210, 212, 215, 219, 222, 228, read whole with tldr). Not verified: whether the kanbangrep design exists to check the checklist against; 3P-CPY-05 flagged AMBIGUOUS.
Revision after review: re-read plan lines 205-232 and 228-236 whole; unique-id grep -o 3P-CPY-[0-9]* | sort -u gives exactly 01-06, so the count of 6 stands. 3P-CPY-05 and 06 lines corrected to the plan text. The checklist restates the rules; it does not map them to kanbangrep behaviour (that mapping is K06 gate 2, not this card). Not done: the protocol's FINAL report in R/reports_dev/ was not written, because the assignment allowed writes only to the checklist and this card; the main agent must decide if it is wanted.
