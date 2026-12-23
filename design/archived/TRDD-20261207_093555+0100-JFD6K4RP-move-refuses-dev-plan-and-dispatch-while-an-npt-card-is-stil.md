---
trdd-id: JFD6K4RP
title: move refuses dev plan and dispatch while an npt card is still open
column: complete
status: archived
created: 2026-12-07T09:35:55+0100
updated: 2026-12-09T05:45:06+0100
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
approval-datetime: 2026-12-07T09:35:55+0100
npt: []
relevant-rules: [81, 82, 83, 84]
implementation-commits: [a356419]
---

# move refuses dev plan and dispatch while an npt card is still open

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. ORDER-NPT-VIOLATED fires only past dev (src/lib/trdd-doctor.ts:1591 PAST_DEV), and move gates npt only for completion columns (src/lib/trdd-store.ts completionGateRefusal :1522). Verified on a scratch corpus: move to dev and to testing both succeed with an open npt. Fix: refuse a move into dispatch, dev or later while any npt is not terminal, and lint the same from dispatch on.

## Design

- Verified by the main agent 2026-12-07: advanceColumn (src/lib/trdd-store.ts:1282) gates only completion-claiming targets (completionGateRefusal :1522, called :1383); lint ORDER-NPT-VIOLATED starts at testing (src/lib/trdd-doctor.ts:1591).
- Plan: (1) a pure helper lists the open npt refs of a card (reuse refCard and TERMINAL_DONE as the lint does); (2) advanceColumn refuses with status 409 a move into dispatch, dev or any column after dev while the list is non-empty, naming the open cards, before any byte is written; (3) PAST_DEV in the lint gains dispatch and dev; (4) unit tests for refuse, pass when all npt are terminal, and pass for moves into todo, plan, blocked. Moves backward or into blocked/failed/superseded stay legal.
- Done 2026-12-07 in a356419; main agent read the new code, ran tests/npt-gate.test.mjs (18 pass), tsc (clean) and the corpus lint (1 pre-existing finding on archived P3A58658). The worker broke the tool contract while orienting (sed, grep, cat, git diff on files); its edits went through fastedit and the main agent re-read the result. The set column bypass is TRDD-QY8C91GH.
## Acceptance

- [x] move refuses a move into dispatch, dev or any later column while an npt card is open, names it, and writes nothing
- [x] moves into todo, plan, blocked and back to planning columns stay legal with an open npt
- [x] lint ORDER-NPT-VIOLATED flags dispatch and dev cards with an open npt, through the same predicate as move
## Approval log

- 2026-12-07T09:35:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T09:59:49+0100 — column → approval. golden rule 82 gate; plan on the card, source checked by the main agent; go-on-yourself in force.
- 2026-12-07T09:59:50+0100 — column → design. golden rule 82 gate; plan on the card, source checked by the main agent; go-on-yourself in force.
- 2026-12-07T09:59:50+0100 — column → design_ai_review. golden rule 82 gate; plan on the card, source checked by the main agent; go-on-yourself in force.
- 2026-12-07T09:59:51+0100 — column → todo. golden rule 82 gate; plan on the card, source checked by the main agent; go-on-yourself in force.
- 2026-12-07T09:59:51+0100 — column → verify_assumptions. golden rule 82 gate; plan on the card, source checked by the main agent; go-on-yourself in force.
- 2026-12-07T09:59:52+0100 — column → plan. golden rule 82 gate; plan on the card, source checked by the main agent; go-on-yourself in force.
- 2026-12-07T09:59:52+0100 — column → dispatch. golden rule 82 gate; plan on the card, source checked by the main agent; go-on-yourself in force.
- 2026-12-07T09:59:53+0100 — column → dev. golden rule 82 gate; plan on the card, source checked by the main agent; go-on-yourself in force.
- 2026-12-07T10:11:15+0100 — column → testing. code committed a356419; single test file and typecheck green.
- 2026-12-09T05:44:20+0100 — column → ai_review. 2026-12-09: main agent re-ran tests/npt-gate.test.mjs on the current code (18 of 18 pass) and read nptGateRefusal and openNptRefs; one shared predicate for lint and move, as the card plans.
- 2026-12-09T05:44:29+0100 — column → human_review. 2026-12-09: AI review done (previous step); the owner's go-on-yourself lets the main agent do the human review, next step.
- 2026-12-09T05:45:06+0100 — COMPLETE by main-agent@3-pillars-tasks-management. 2026-12-09: human review done in the owner's place; the three acceptance items are ticked after tests/npt-gate.test.mjs passed 18 of 18 on the current code; leftover bypass was TRDD-QY8C91GH.
