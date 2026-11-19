---
trdd-id: JWJNKL5S
title: Tabulate the trddgrep refusal message formats
column: complete
status: archived
created: 2026-11-09T23:14:47+0100
updated: 2026-11-19T19:25:48+0100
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
implementation-commits: [6f12f10]
---

# Tabulate the trddgrep refusal message formats

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K12, npt derived: Tabulate the trddgrep refusal message formats.
## Done when
- [x] Tabulate the trddgrep refusal message formats

## Approval log

- 2026-11-09T23:14:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T18:54:36+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. dispatched by the main agent to subagent, haiku medium
- 2026-11-19T18:58:44+0100 — column → testing by main-agent@3-pillars-tasks-management. 1 box met; research table written at design/specs/kanbangrep/trddgrep-refusal-formats.md
- 2026-11-19T19:07:17+0100 — column → dev by main-agent@3-pillars-tasks-management. box 1 unticked: parseEditFlags texts, the absent-children guard, index, registry and fence messages and the row 134 exit are still open
- 2026-11-19T19:20:13+0100 — column → testing by main-agent@3-pillars-tasks-management. box 1 met: four open items finished, spec rows 135-162 added and rows 101, 125-127, 134 corrected; no tests run
- 2026-11-19T19:25:47+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main-agent review of the table and its open list
- 2026-11-19T19:25:48+0100 — COMPLETE by main-agent@3-pillars-tasks-management. table done in 6f12f10; open cells carried to TRDD-O5F2KUBN.

## Results (2026-11-19)

Path: design/specs/kanbangrep/trddgrep-refusal-formats.md. 162 main-table rows (one per message format, numbered 1-162); the separate Lib text table holds 18 bullet lines and is not counted. Sites read: 85 process.exit calls in src/scripts/trddgrep.mjs (168 grep hits, comments included, are not the count), 37 in src/lib/pillar/cli.ts (only parseEditFlags and runPillarEdit reached via edit), 9 in src/lib/pillar/stdio.ts. Not tabulated, with reason: trdd-doctor lint findings (data output, not refusals); trdd-edit-guard.ts (not reached); takeFlag in cli.ts (not reached by trddgrep); design-root.ts and index-open.ts (no message text of their own, checked). Listed in spec section 5.
Rows 135-162 added in the finishing pass: parseEditFlags UsageErrors (rows 135-141), registry, index-decision warnings, index-open fallback, IndexFaultError and migration messages, state-dir, fence and mapping refusals (rows 142-162). Row 134 traced: not reached by any trddgrep path, so no exit. Row 101 now cites the absent-children guard (trdd-store.ts:1554-1557). GuardedEditError throws are at cli.ts:800, :1027 and :1210; rows 125-127 corrected from :801, :1028, :1211. Still open: the json-io error texts behind the registry rows (<reg.error>), not read.
Main agent review: the table (6f12f10) lists every format found; the untraced exits and placeholder inner texts of spec section 5 are carried to TRDD-O5F2KUBN, which tests them. Box 1 accepted on that basis.
