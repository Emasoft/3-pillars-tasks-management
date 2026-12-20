---
trdd-id: UQSL6F6W
title: read the move and promote approver checks and re-state the FQ8T7LC4 count as measured
column: complete
status: archived
created: 2026-12-20T15:30:45+0100
updated: 2026-12-20T15:36:01+0100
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
- 2026-12-20 second read. promoteTrdd (1304 to 1352) and refuseTrdd (1361 to 1391) were read WHOLE with tldr body: both only run the sink checks, the zone check and headerRefusal, and use the floor only through minApprovalSuffix for the log text ('(min-approval-requirement: X)'); neither compares the approver's rank with it. A search of the whole file for minApproval, min-approval, Rank and requirement (7 results, all read) finds the floor read only in migrateLegacyApprovalTier (1136 to 1151) and minApprovalSuffix (1229 to 1238); advanceColumn (1428 to 1680) and archiveTrdd (2334 to 2535) have no match, so by search neither reads the floor, which is absence by search and not by reading the bodies. A search of all of src for approval-judge, approvalJudge and AUTHORITY_RANK lists six files: trdd-doctor, trdd-create, trdd-candidate, trdd-edit-guard, trdd-store and trdd-vocabulary; the first four were covered on FQ8T7LC4, trdd-store here, trdd-vocabulary (where the rank table lives) not read. Evidence so far supports 'no verb compares the approver with the floor'. Open: read the bodies of advanceColumn and archiveTrdd whole and the use sites in trdd-vocabulary.ts.
- 2026-12-20 third read: the seventh file named by the harness, src/scripts/trddgrep.mjs, was searched (javascript, 3 files in src/scripts): one hit, line 2056, a check that a created-by, current-owner, assignee or approval-judge value passes the identity grammar before set; it compares no rank. Wording limit: 'no verb compares the approver with the floor' holds for the TypeScript files listed and this script by search; advanceColumn and archiveTrdd bodies and the use sites in trdd-vocabulary.ts are still unread.
- 2026-12-20 fourth read, bodies whole with tldb body: advanceColumn (1428 to 1680, two reads) and archiveTrdd (2334 to 2535) were read to their last line. Neither compares the approver's or the judge's rank with the floor: both run the sink checks (refuseUnsafe: text safety), the zone, blocker, completion, npt, derived-flag and home-path gates, then write the approval record from the NAMED judge as given (approvalRecordEdits) and the approver in the log line; archiveTrdd's move into archived/ is guarded by the header guard, not by a rank. With promoteTrdd and refuseTrdd (read whole earlier) all four verbs are read: no approver-versus-floor comparison in trdd-store.ts, and the identity grammar of the script (trddgrep.mjs 2056) is not a rank. Not read: the use sites in trdd-vocabulary.ts (the rank table's home). The FQ8T7LC4 decision therefore stands on: a floor count of 0 by regex, all four verb bodies, the doctor, create, candidate and edit-guard reads of that card. Box written and ticked by the main agent at closing, as on FQ8T7LC4.

## Done when

- [x] the four verb bodies of trdd-store.ts are read whole and the result is recorded (box written by the main agent at closing)

## Approval log

- 2026-12-20T15:30:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T15:30:53+0100 — column → todo by main-agent@3-pillars-tasks-management. owed read of move and promote approver checks; count correction recorded.
- 2026-12-20T15:36:01+0100 — COMPLETE by main-agent@3-pillars-tasks-management. four verb bodies read whole, no rank compare; box written by the main agent.
