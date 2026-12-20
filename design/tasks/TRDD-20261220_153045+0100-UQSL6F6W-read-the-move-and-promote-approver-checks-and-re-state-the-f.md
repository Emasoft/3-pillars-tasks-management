---
trdd-id: UQSL6F6W
title: read the move and promote approver checks and re-state the FQ8T7LC4 count as measured
column: todo
status: tasked
created: 2026-12-20T15:30:45+0100
updated: 2026-12-20T15:32:10+0100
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

## Notes

- 2026-12-20 read of the approver handling in src/lib/trdd-store.ts, by a regex search of the file for approval-judge, AUTHORITY_RANK and approver, whole result read (14 results). Matched lines only, the function bodies were NOT read whole: promoteTrdd (1304 to 1352), refuseTrdd (1361 to 1391), advanceColumn (1428 to 1680) and archiveTrdd (2334 to 2535) take the approver as a string, pass it with the iso stamp through refuseUnsafe (a text-safety check, TRDD-BIARK6KN) and write it as approval-judge (promote 1334, record built by approvalRecordEdits 1298) and as the log-line name. AUTHORITY_RANK matched nowhere in this file. So by the matched lines no move or promote path compares the approver's rank with min-approval-requirement; the FQ8T7LC4 reason 'no rule compares judge with floor' also holds for these verbs, as far as the matches show. Status of the FQ8T7LC4 closure: provisional, resting on matched lines, one line-start-and-quoted floor count, and my own inference; this card stays open until the four function bodies are read whole. Counts quoted from the search tool (724 files, 702 approval-judge hits) were not recounted by a second command.

## Approval log

- 2026-12-20T15:30:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T15:30:53+0100 — column → todo by main-agent@3-pillars-tasks-management. owed read of move and promote approver checks; count correction recorded.
