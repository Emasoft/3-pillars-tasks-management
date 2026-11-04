---
trdd-id: SEDTR2J8
title: parent-trdd and blocked-by refs from a LOCAL card to a PROJECT card still resolve in one root only
column: ai_review
status: tasked
created: 2026-11-04T01:45:48+0100
updated: 2026-11-04T02:09:59+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-04T01:45:48+0100
implementation-commits: [2fa06a4]
---

# parent-trdd and blocked-by refs from a LOCAL card to a PROJECT card still resolve in one root only

## Finding

Review of b954175 (TRDD-PFLTAJEM), 2026-11-04, ? INFERRED, not measured: b954175 resolves npt and eht refs of a LOCAL card through its PROJECT sibling (flockChildLookup, src/lib/trdd-graph.ts). The TRDD rule also lets a LOCAL card cite a PROJECT card in parent-trdd and blocked-by, and those still resolve through the own root only (parent check near trdd-graph.ts ~450 reports childMissing; blocker resolution reports a dangling or unresolved blocker). A related possible false error: childDerivedFalse may fire when a LOCAL card names in eht an independent PROJECT card that says derived: false. USER-scope cards are deliberately excluded: the rule sanctions only LOCAL citing PROJECT.

## Done when

- [x] measured on a scratch LOCAL corpus with a PROJECT sibling: a LOCAL card with parent-trdd and with blocked-by naming a PROJECT card, and an eht naming a PROJECT card with derived: false (record lint and move output)
Measured 2026-11-04 (reports_dev/smart-worker/20261104_015234+0100-sedtr2j8-measure.md):
- CONFIRMED: parent-trdd and blocked-by naming an existing PROJECT card read as missing (trdd-graph.ts:486, :579; trdd-doctor.ts:1381-1390, plus the released branch at :1393 read by the orchestrator), and a done PROJECT blocker cannot release a LOCAL card (move exits 2; trdd-store.ts:1171, twin :1772 inferred at measurement time, tested in 2fa06a4).
- REFUTED: the derived: false finding crosses roots and matches the same-root control.
- Known limit, not in scope (traced by the 2fa06a4 worker): findOrderCycles (trdd-graph.ts:641, byId.has) and readyQueueFrom (next) stay single-root; readyQueueFrom counts an unresolved ref as done, so a LOCAL card blocked by an open PROJECT card may rank as ready (? INFERRED, carded below).
Follow-up: TRDD-HQJDM7TH; the editTrdd ref guard (trdd-store.ts:519) is fixed in 2fa06a4 but untested, because no CLI verb reaches it.
- [x] each confirmed case resolves through the same flockChildLookup resolver, PROJECT never looking into LOCAL; or the reason a case stays single-root is recorded
- [x] tests with mutations for each confirmed case

## Approval log

- 2026-11-04T01:45:48+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T01:45:52+0100 — column → todo by user. USER directive 2026-11-03: fix all the tools issues. (review of b954175)
- 2026-11-04T01:56:26+0100 — column → dev by main-agent@3-pillars-tasks-management. measured: two cases confirmed; fix in progress
- 2026-11-04T02:09:59+0100 — column → testing. 2fa06a4: 212/212 tests, typecheck 27 baseline
- 2026-11-04T02:09:59+0100 — column → ai_review. 2fa06a4: boxes met; review pending
