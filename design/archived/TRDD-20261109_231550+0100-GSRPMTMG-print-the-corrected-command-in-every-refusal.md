---
trdd-id: GSRPMTMG
title: Print the corrected command in every refusal
column: complete
status: archived
created: 2026-11-09T23:15:50+0100
updated: 2026-12-25T19:18:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:50+0100
labels: [3pillars-tools]
---

# Print the corrected command in every refusal

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K149.
Template: T-FEAT (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [x] each usage refusal of trddgrep, prrdgrep and specgrep ends with a `try:` line built from the input, such as the nearest legal column

## Evidence

- 2026-12-25: src/lib/pillar/correction.ts; tests/correction-line.test.mjs holds eleven misspelled commands of the four tools, that the offered command runs, and the cases where nothing is offered.

## Approval log

- 2026-11-09T23:15:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:18:41+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and tested. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
