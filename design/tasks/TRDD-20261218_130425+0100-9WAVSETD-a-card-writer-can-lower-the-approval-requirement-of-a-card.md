---
trdd-id: 9WAVSETD
title: A card writer can lower the approval requirement of a card
column: design
status: tasked
created: 2026-12-18T13:04:25+0100
updated: 2026-12-18T13:14:23+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T13:04:25+0100
---

# A card writer can lower the approval requirement of a card

Found by the BIARK6KN code review 2026-12-18 (observed, also before fc7f697). min-approval-requirement is not a guarded field. Current decision (main agent, replaces never lower): see the Notes section. Report in reports_dev/code-reviewer of 2026-12-18.

## Notes

2026-12-18 reproduced on a scratch card, set user to none exits 0. No test or src caller lowers it. Policy (main agent): fill or raise is free; lowering is refused by set and edit unless --approver user and --reason are given, which write an Approval log line. --approver is not authenticated, so this records who lowered it and does not prevent a false claim.
2026-12-18 scope of the fix: set and edit have no --approver or --reason today (move has them), so both flags must be added. Library editTrdd can also change the field and must refuse lowering too (read from the code, not reproduced). The policy needs a design before dev.
2026-12-18 caveat of the policy: --approver is not authenticated, so it is no user gate. An agent passes --approver user only on an actual order of the user, quoted in --reason.

## Approval log

- 2026-12-18T13:04:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T13:14:23+0100 — column → design. needs a design before dev.
