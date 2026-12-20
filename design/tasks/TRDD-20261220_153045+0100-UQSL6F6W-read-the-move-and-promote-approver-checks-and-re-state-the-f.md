---
trdd-id: UQSL6F6W
title: read the move and promote approver checks and re-state the FQ8T7LC4 count as measured
column: todo
status: tasked
created: 2026-12-20T15:30:45+0100
updated: 2026-12-20T15:30:53+0100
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
approval-datetime: 2026-12-20T15:30:45+0100
---

# read the move and promote approver checks and re-state the FQ8T7LC4 count as measured

Owed by the archived TRDD-FQ8T7LC4, whose box I wrote and ticked myself at closing. (1) Read the approver checks of the move and promote verbs in src/lib/trdd-store.ts (searched for approval-judge reads only in the doctor, candidate, create and edit-guard files; these two verbs were not searched). (2) Correction to the FQ8T7LC4 count, measured 2026-12-20 with tldr search --regex over 724 files under design/ at -k 1000: the unanchored pattern 'min-approval-requirement:\s*["']?(user|manager|chief-of-staff|orchestrator)' matches one line, a prose note on GJDICB30, no header; 'approval-judge:' matches 702 files, all with a floor of none by the floor count; 'approval-tier' matches only prose in 8 places. So the count of cards with a judge below a floor is 0 for line-start, quoted and indented spellings of the floor; the judge values themselves were not read one by one. The reason 'self-attested, a rank rule catches honest mistakes only' is an inference from the plugin minting no tokens, not a cited rule.

## Approval log

- 2026-12-20T15:30:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T15:30:53+0100 — column → todo by main-agent@3-pillars-tasks-management. owed read of move and promote approver checks; count correction recorded.
