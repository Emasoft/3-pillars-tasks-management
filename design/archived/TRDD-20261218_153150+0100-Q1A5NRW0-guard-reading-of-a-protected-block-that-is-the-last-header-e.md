---
trdd-id: Q1A5NRW0
title: Guard reading of a protected block that is the last header entry may differ from the reader
column: complete
status: archived
created: 2026-12-18T15:31:50+0100
updated: 2026-12-20T13:49:13+0100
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
approval-datetime: 2026-12-18T15:31:50+0100
---

# Guard reading of a protected block that is the last header entry may differ from the reader

BIARK6KN 2026-12-18. Named as open by the implementation worker, direction unknown. One case run, a last entry written as |+ followed by a stray line, emptying that line is accepted and show --json reads the value as before plus nothing extra (user and one newline). Other directions not probed.

## Acceptance

- [x] value-changing edits of a guarded block scalar that is the LAST header entry are refused, probed on the branch build with captured exit codes and byte comparison (box added 2026-12-20 by the main agent; the over-refusal direction is NOT probed and no test was added)

## Notes

- 2026-12-20 probed on a hand-written card whose last header entry is approval-judge as a keep block scalar (|+, one text row, one blank row, then the fence): three edits that change the value read by the parser (add a trailing blank row, add a text row, change the text row) each exit 2 'guarded field(s) approval-judge would change', card bytes identical to the copy taken before each call (cmp, per call). The case first run on 2026-12-18 (emptying a stray line, value unchanged) is value-preserving, so accepting it is not a hole. NOT probed: the over-refusal direction (a value-preserving edit the guard refuses) and the other block styles as last entry; no test added. A card that still wants the over-refusal direction would be a new card.

## Approval log

- 2026-12-18T15:31:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:49:13+0100 — COMPLETE by main-agent@3-pillars-tasks-management. value-changing directions probed and refused; over-refusal unprobed, disclosed.
