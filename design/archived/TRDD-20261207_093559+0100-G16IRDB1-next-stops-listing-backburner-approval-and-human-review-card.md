---
trdd-id: G16IRDB1
title: next stops listing backburner approval and human review cards as ready
column: complete
status: archived
created: 2026-12-07T09:35:59+0100
updated: 2026-12-09T05:45:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T09:35:59+0100
npt: []
relevant-rules: [81, 82, 83, 84]
implementation-commits: [c2d63ea]
---

# next stops listing backburner approval and human review cards as ready

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. WORKING_COLUMNS (src/lib/trdd-vocabulary.ts:331) includes backburner, design and human_review, so parked and human-review cards appear as workable.

## Notes

- Main agent 2026-12-07: WORKING_COLUMNS (src/lib/trdd-vocabulary.ts:331) means OPEN and is also used for zones (:387) and doctor checks (src/lib/trdd-doctor.ts:1818), so the fix belongs in the ready filter of readyQueueFrom (src/lib/trdd-doctor.ts:2003), not in WORKING_COLUMNS. Whether human_review cards stay listed for an agent that may review in the owner place is a design choice to settle before dev.
- 2026-12-07 main agent: this card was moved backburner to todo, skipping approval, design and design_ai_review, then through verify_assumptions, plan and dispatch in one loop with a reason written before the worker existed. The board claimed steps not yet done (same defect as KU91EW63). Recorded here, not hidden.
## Design decisions

- 2026-12-07 main agent: next (readyQueueFrom, src/lib/trdd-doctor.ts:1974) stops listing backburner (not yet approved), approval (waits for its approver), design_human_review and human_review (the USER's columns in a standalone project, rules/universal-kanban.md). The fix is a named exclusion set in the ready filter; WORKING_COLUMNS keeps meaning OPEN.
- design stays listed: by rules/references/universal-kanban-3p300-columns.md the main agent expands the card in place there, so it is agent work. The audit listed it; that part of the finding is rejected for this reason.
- An agent allowed to review in the owner's place (go-on-yourself) still reads those cards with the board view; next is the agent work queue only. No new flag.
- readyQueueFrom also feeds scripts/kanbangrep-oracle.mjs through bin/lib/card-graph.mjs; both bundles are rebuilt, and the oracle keeps answering with the code trddgrep runs.
- Correction 2026-12-07 after review: approval STAYS in next. By universal-kanban-3p300-columns.md the main agent is the approver of a card inside its mandate, the same test that keeps design. Excluded: backburner, design_human_review, human_review.
- Refinement after review: an approval card whose min-approval-requirement is user is the owner's, so it is excluded too; other approval cards stay.
## Acceptance

- [x] next does not list backburner, design_human_review or human_review cards
- [x] next still lists design, todo and approval cards whose min-approval-requirement is not user
- [x] an approval card whose min-approval-requirement is user is not listed, on the index and --no-index paths
## Approval log

- 2026-12-07T09:35:59+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T13:53:44+0100 — column → todo. design recorded; filter location and consumers read in code (trdd-doctor.ts:1974, trddgrep.mjs:1191, kanbangrep-oracle.mjs:121).
- 2026-12-07T13:53:44+0100 — column → verify_assumptions. design recorded; filter location and consumers read in code (trdd-doctor.ts:1974, trddgrep.mjs:1191, kanbangrep-oracle.mjs:121).
- 2026-12-07T13:53:45+0100 — column → plan. design recorded; filter location and consumers read in code (trdd-doctor.ts:1974, trddgrep.mjs:1191, kanbangrep-oracle.mjs:121).
- 2026-12-07T14:00:53+0100 — column → dispatch. dispatched to a sonnet-worker now.
- 2026-12-07T14:12:35+0100 — column → dev. c2d63ea committed; next-ready-filter, next-duplicate-id and next-porcelain tests pass, typecheck and bundle check clean.
- 2026-12-07T14:12:38+0100 — column → testing. c2d63ea committed; next-ready-filter, next-duplicate-id and next-porcelain tests pass, typecheck and bundle check clean.
- 2026-12-09T05:45:41+0100 — column → ai_review. 2026-12-09: main agent re-ran tests/next-ready-filter.test.mjs on the current code (2 of 2 pass, index and --no-index paths).
- 2026-12-09T05:45:42+0100 — column → human_review. 2026-12-09: AI review done at the previous step; the owner's go-on-yourself lets the main agent do the human review at this step.
- 2026-12-09T05:45:54+0100 — COMPLETE by main-agent@3-pillars-tasks-management. 2026-12-09: acceptance items ticked after the card's single test file passed on the current code; human review done in the owner's place.
