---
trdd-id: 3I95CV38
title: the shipped kanban rule and its column reference define columns by ai-maestro roles and ai-maestro PRRD rules
column: complete
status: archived
created: 2026-11-18T23:55:55+0100
updated: 2026-11-19T19:22:52+0100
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
approval-datetime: 2026-11-18T23:55:55+0100
implementation-commits: [21d29bc]
---

# the shipped kanban rule and its column reference define columns by ai-maestro roles and ai-maestro PRRD rules

## Issue
Read by the main session 2026-11-18 while listing the columns: `rules/references/universal-kanban-3p300-columns.md` defines the 3.0.0 columns from the ai-maestro spec (`governance-rules` head `c8b0e9cb`) and cites ai-maestro `PRRD G3.1`-`G10.1`; `design_ai_review` is "reviewed by the COS or the MANAGER", `approval` names chief-of-staff or manager as approvers, and `plan` cites ai-maestro `PRRD G10.1`. Those are roles and rules of another product. A standalone install has one Claude and the USER (as `rules/universal-kanban.md` itself says in its mono-agent section). TRDD-QOTJU5XU has an open box to reconcile the installed rules with the removed agent code; this card is that point for the kanban rule and its reference.
## Task
Define each column by what must be true of the card, with the standalone actors (the project Claude and the USER), and cite only this plugin's own spec or PRRD; keep the column names and order unchanged.
## Acceptance
- [x] Neither file names an ai-maestro role or rule as part of a column definition.

## Approval log

- 2026-11-18T23:55:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:13:29+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high
- 2026-11-19T19:19:12+0100 — column → testing by main-agent@3-pillars-tasks-management. 1 box met; single test file passes 10 of 10
- 2026-11-19T19:22:52+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main-agent review of the rules diff
- 2026-11-19T19:22:52+0100 — COMPLETE by main-agent@3-pillars-tasks-management. implemented in 21d29bc; box met.

## Results (2026-11-19)

Changed rules/universal-kanban.md: vocabulary paragraph now cites VALID_COLUMNS in src/lib/trdd-vocabulary.ts line 184 (dropped TRDD-UNTF690M, PRRD G2.1, spec head c8b0e9cb, and the 3P-KAN-17..21 ids); Mono-agent exception bullet drops the 3P-ZON-06 spec 4.0.0 citation. Changed rules/references/universal-kanban-3p300-columns.md: header cites VALID_COLUMNS line 184 instead of ai-maestro spec and PRRD; approval and design_ai_review name only the USER or the project Claude (main agent); design drops COS, DESIGNER, 3P-TRDD-13; plan drops PRRD G10.1 and keeps the plan-file obligation in words. Column names, order and meanings unchanged. Grep of both files for maestro, COS, chief-of-staff, manager, orchestrator, PRRD G, governance-rules, c8b0e9cb, 3P-KAN: 4 hits, all outside column definitions: universal-kanban.md lines 6, 7, 9 (layering note, out of scope) and line 109 (Why this exists, out of scope). Test: node --test tests/rules-text.test.mjs, 10 of 10 pass, exit 0, output at reports_dev/fast-worker/3i95/test-output.txt. Not verified: the installed copy under the 3P_DATA_DIR installer; that VALID_COLUMNS line 184 stays current. Gap: no spec or PRRD rule of this plugin owns the column vocabulary.
Review follow-up: (1) the 22-column set is DEFAULT_STATUSES in src/types/task.ts (22 values); VALID_COLUMNS in src/lib/trdd-vocabulary.ts is the 27-value legal set (the 22 plus five bracket values). Both rule files now cite these symbols with no line numbers, because line numbers drift. (2) The approval and design meanings are narrowed on purpose: requirement 1 of the main agent says the columns name only the USER and the project Claude (main agent), so approval waits for the USER or for the main agent inside its mandate, and design is done by the project Claude. The min-approval-requirement approver wording went with the roles it named. (3) Box 1 rests on grep and reading of both files; no test pins column text; rules-text test rerun 10 of 10 pass, exit 0. (4) Grep second pass (3P-, UNTF, PRRD, spec 4.0, TRDD-id pattern): the only hits are the path src/lib/trdd-vocabulary.ts, matched by the TRDD-id pattern under a case-insensitive match (false positive); no real TRDD id, PRRD or 3P- citation remains.
Review follow-up 2: the first Results paragraph is superseded on two points. (a) Its citation of VALID_COLUMNS line 184 as the 22-column source is superseded: the 22-column set is DEFAULT_STATUSES at src/types/task.ts line 32; VALID_COLUMNS at src/lib/trdd-vocabulary.ts line 184 is the 27-value legal set. Line numbers are restored in both rule files, as requirement 2 asked, with the drift risk accepted. (b) Its statement that column meanings are unchanged is superseded: approval and design were narrowed to the USER and the project Claude (main agent) under requirement 1; column names and order are unchanged. Banned-term grep re-run on the final files (maestro, COS, chief-of-staff, manager, orchestrator, PRRD, 3P-, UNTF, c8b0e9cb, governance-rules): reference file 0 hits; universal-kanban.md 4 hits, lines 6, 7, 9 (layering note) and 109 (Why this exists), both out of scope. Test rerun: 10 of 10 pass, exit 0. This test pins no column text, so it shows only that nothing else broke, not that the new wording is right. Main agent to confirm the narrowing: approval drops the min-approval-requirement wording, and design drops the implementer-outside-a-team case.
Main agent review: diff read; approval restored to name min-approval-requirement (the tool still reads it) with the standalone approvers; design and design_ai_review narrowed to the main agent on purpose; committed in 21d29bc. Gap kept open: no spec or PRRD rule of this plugin owns the column vocabulary; the rules cite the source constants.
