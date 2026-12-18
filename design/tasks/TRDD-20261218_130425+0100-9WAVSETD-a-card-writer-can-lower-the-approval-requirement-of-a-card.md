---
trdd-id: 9WAVSETD
title: A card writer can lower the approval requirement of a card
column: todo
status: tasked
created: 2026-12-18T13:04:25+0100
updated: 2026-12-18T13:06:57+0100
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

Found by the BIARK6KN code review 2026-12-18 (observed, also before fc7f697). min-approval-requirement is not a guarded field. Decision of the main agent under the full autonomy goal: a writer may fill or raise it, not lower it. Report in reports_dev/code-reviewer of 2026-12-18.

## Notes

2026-12-18 reproduced on a scratch card, set user to none exits 0. No test or src caller lowers it. Policy (main agent): fill or raise is free; lowering is refused by set and edit unless --approver user and --reason are given, which write an Approval log line. --approver is not authenticated, so this records who lowered it and does not prevent a false claim.

## Approval log

- 2026-12-18T13:04:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
