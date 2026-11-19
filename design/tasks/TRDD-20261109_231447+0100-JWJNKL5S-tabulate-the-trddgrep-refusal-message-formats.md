---
trdd-id: JWJNKL5S
title: Tabulate the trddgrep refusal message formats
column: dev
status: tasked
created: 2026-11-09T23:14:47+0100
updated: 2026-11-19T19:07:17+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:47+0100
labels: [kanbangrep, kgrep-e2]
---

# Tabulate the trddgrep refusal message formats

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K12, npt derived: Tabulate the trddgrep refusal message formats.
## Done when
- [ ] Tabulate the trddgrep refusal message formats

## Approval log

- 2026-11-09T23:14:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T18:54:36+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. dispatched by the main agent to subagent, haiku medium
- 2026-11-19T18:58:44+0100 — column → testing by main-agent@3-pillars-tasks-management. 1 box met; research table written at design/specs/kanbangrep/trddgrep-refusal-formats.md
- 2026-11-19T19:07:17+0100 — column → dev by main-agent@3-pillars-tasks-management. box 1 unticked: parseEditFlags texts, the absent-children guard, index, registry and fence messages and the row 134 exit are still open

## Results (2026-11-19)

Path: design/specs/kanbangrep/trddgrep-refusal-formats.md. 134 main-table rows (one per message format, numbered 1-134); the separate Lib text table holds 18 bullet lines and is not counted. Sites: 85 process.exit calls read in src/scripts/trddgrep.mjs (168 grep hits, including comments, are not the count of sites read), 37 in src/lib/pillar/cli.ts (only runPillarEdit reached via edit), 9 in src/lib/pillar/stdio.ts. Still open (box 1 unticked): row 134 exit not traced; parseEditFlags UsageError texts (cli.ts:118-271, reached by trddgrep edit) not read to each message; index, registry and frontmatter-fence messages not tabulated beyond rows 28-33 and 121; trdd-doctor lint findings out of scope (data output, not refusals). Listed in spec section 5.
Rows 122-134 added: completion-gate refusals, PRRD-only sites (cli.ts:801, :1028, :1211, not reached by trddgrep), cannot-bump, rename/stage, 3P-KAN-06 and SectionNotFoundError. Rows 82-94 traced: new (T:1719-1721), set (T:1654 to T:1773-1774), edit (inside row 120). Added rows for validateTrddCandidate, archivedWriteRefusal/archivedEditRefusal, completionGateRefusal, createTrdd throws, StaleDocumentError, edit-guard throws, index-verify describe. Still not read: the absent-children guard (trdd-store.ts:1557 head) and the GuardedEditError sites at cli.ts:800, :1027, :1210. Verb list for row 3 corrected to the parseVerbArgs callers.
