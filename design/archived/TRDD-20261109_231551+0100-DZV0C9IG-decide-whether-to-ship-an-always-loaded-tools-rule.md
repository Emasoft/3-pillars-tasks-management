---
trdd-id: DZV0C9IG
title: Decide whether to ship an always-loaded tools rule
column: complete
status: archived
created: 2026-11-09T23:15:51+0100
updated: 2026-12-26T17:01:08+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:51+0100
labels: [3pillars-tools]
---

# Decide whether to ship an always-loaded tools rule

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K152.
Template: T-SPIKE (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [x] rule: ship rules/3-pillars-tools.md (at most 30 lines) only if it is smaller than the verb tables it would replace and, with it loaded, the K141 probe still scores 10 of 10; else the skill alone

## Notes

2026-12-26, decided: the skill alone. In the probe of TRDD-W2NFHTI3 a small model with the skill and no such rule named the right tool ten times of ten, so a rule could not make it better, and it would cost its length in every session of every project. The shipped rules hold no table of verbs that it could replace.

## Approval log

- 2026-11-09T23:15:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T17:01:08+0100 — COMPLETE by main-agent@3-pillars-tasks-management. decided by the probe: no always-loaded rule. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
