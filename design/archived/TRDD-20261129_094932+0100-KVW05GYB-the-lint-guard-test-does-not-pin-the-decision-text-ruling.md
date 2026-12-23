---
trdd-id: KVW05GYB
title: the lint guard test does not pin the decision-text ruling
column: complete
status: archived
created: 2026-11-29T09:49:32+0100
updated: 2026-11-29T09:53:30+0100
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
approval-datetime: 2026-11-29T09:49:32+0100
implementation-commits: [cb5e7f1]
---

# the lint guard test does not pin the decision-text ruling

## Issue
Review of d77a535 (TRDD-T2D3IT36). The guard test in tests/lint-card-id.test.mjs lists GRAPH-DECISION-BLOCKER in GRAPH_NAMES_NO_CARD, but its message can name a card (DHFJ9WSD on this corpus), and BLOCKER-DECISION-PENDING, a doctor rule, is in no set. No fixture has decision text that names another card, so the ruling of b0afad3 (a card id inside free decision text is prose, so these two set no related) is untested, and a later fixture would turn the guard red with no explanation.

## Acceptance
- [x] The guard has an explicit DECISION_TEXT_RULES set holding GRAPH-DECISION-BLOCKER and BLOCKER-DECISION-PENDING, with a comment citing the ruling of b0afad3, and check 3 skips findings by that rule code.
- [x] A fixture card has a blocked-by decision whose text names another fixture card; the test asserts both decision findings are emitted, carry no related, and that lint of the named card does not show them.
- [x] tests/lint-card-id.test.mjs passes when run alone.

## Approval log

- 2026-11-29T09:49:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:49:35+0100 — column → dev by main-agent@3-pillars-tasks-management. found by the review of d77a535; standalone project, main agent approves.
- 2026-11-29T09:53:30+0100 — COMPLETE by main-agent@3-pillars-tasks-management. three boxes proven; pinned in cb5e7f1.

## Notes

2026-11-29 main agent: corrects the frozen note of TRDD-T2D3IT36, which says the guard lists GRAPH-DECISION-BLOCKER as naming no card: its message can name a card; decision text is prose by the ruling of b0afad3.
2026-11-29 main agent: the frozen note of TRDD-T2D3IT36 also says the full emitter list is in the b0afad3 message; that message names only the design, the list is in reports_dev/sonnet-worker/20261129_093859+0100-T2D3IT36.md (gitignored) and in the guard test table of tests/lint-card-id.test.mjs.
