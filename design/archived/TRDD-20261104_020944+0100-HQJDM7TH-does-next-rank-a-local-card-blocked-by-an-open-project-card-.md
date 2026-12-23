---
trdd-id: HQJDM7TH
title: does next rank a LOCAL card blocked by an open PROJECT card as ready
column: complete
status: archived
created: 2026-11-04T02:09:44+0100
updated: 2026-12-03T12:02:12+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-04T02:09:44+0100
implementation-commits: [4c6c06a]
---

# does next rank a LOCAL card blocked by an open PROJECT card as ready

## Finding

The 2fa06a4 worker (TRDD-SEDTR2J8, reports_dev/smart-worker/20261104_020741+0100-sedtr2j8-fix.md) read readyQueueFrom in src/lib/trdd-doctor.ts (~1797, the next verb) and findOrderCycles in src/lib/trdd-graph.ts:641 (byId.has): both resolve refs in one root, and readyQueueFrom counts an unresolved ref as done. ? INFERRED, not measured: a LOCAL card whose blocked-by or npt names an OPEN PROJECT card may rank as ready in next, and a wait-for ring crossing roots is not detected.

## Done when

- [x] measured on a scratch LOCAL corpus with a PROJECT sibling, with same-root controls: next with a LOCAL card blocked by an open PROJECT card, a todo LOCAL card whose npt names an open PROJECT card (the sharper case: it is not in the blocked column), and a cross-root wait-for ring
Measured 2026-11-04 (reports_dev/smart-worker/20261104_022314+0100-hqjdm7th-measure.md):
- CONFIRMED: next, why and roots (src/scripts/trddgrep.mjs walkCards :537, loadGraph :666-676, done :677-680, openBlockers :689-690; readyQueueFrom isDone src/lib/trdd-doctor.ts:1798-1818) load one root and count a ref outside it as done. A LOCAL card whose npt, or whose blocked-by while not in column blocked, names an open PROJECT card is reported READY, and roots/why never name it.
- REFUTED: a LOCAL card in column blocked is never ready on either side (trdd-doctor.ts:1817).
- REFUTED: a legal cross-root ring cannot exist, because it needs a forbidden PROJECT-to-LOCAL edge, so findOrderCycles stays single-root by rule (settled, not a limit).
- REFUTED: nothing in this repo evaluates unblock-when; its only reader is trdd-doctor.ts:1891 (the fix scope), and the rule names the janitor trdd-drift.py evaluator.
- Not tested: unblocks, board, the index path, USER roots.
- Design taken: sibling PROJECT cards are lookup-only (they feed done and open checks, appear in why and roots as a leaf under CROSS-ROOT HOLDUPS, tagged [PROJECT], never as ROOT or ROOT CAUSE, are never ranked by next). The base rule step 14 (one board, tools scan every scope root) points the other way; whether next should rank PROJECT cards from a LOCAL root is a USER decision.
4c6c06a (2026-11-04): trddgrep.mjs resolves a miss through findTrddInSibling (outside, lookup-only, never in cards or byId); cardOf feeds done, blockers and openBlockers; next names the PROJECT board when every holdup is there; readyQueueFrom requires the resolver at both callers; an index run equals --no-index in every new test (the in-tree LOCAL root never builds an index, index-decision.ts:114). 6 tests, 10 mutation proofs (reports_dev/smart-worker/20261104_023824+0100-hqjdm7th-fix.md). Orchestrator run: 218/218 tests, typecheck 27 baseline. Known: the doctor readyQueue(designDir) has no production caller, so no CLI test reaches it.
Review of 4c6c06a (2026-11-04):
- refuted: the roots null crash (blocks comes from openBlockers, trddgrep.mjs:898);
- refuted: the crossRoot path guess (listDocuments is non-recursive, pillar/store.ts:137-150);
- rejected: removing readyQueue, because it is a frozen public API (trdd-doctor.ts:1839);
- noted: the three hand-built miss-path node copies (graph, doctor, trddgrep) are a candidate for one shared builder;
- noted: the cross-root index path is unreachable by construction, because the in-tree LOCAL root never builds an index.
Also check (review of 2fa06a4, ? INFERRED gap): whether unblock-when trdd: predicates (trdd-doctor.ts ~1876-1894) resolve across roots. Optional guard test (review of e5724bd): findTrddInSibling on a PROJECT dir returns null for an id in that root, and from the LOCAL dir returns the PROJECT card.
- [x] each confirmed case resolves through findTrddAcrossRoots (src/lib/trdd-store.ts), or the reason it stays single-root is recorded
- [x] tests with mutations for each confirmed case

## Approval log

- 2026-11-04T02:09:44+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T02:09:47+0100 — column → todo. USER directive 2026-11-03: fix all the tools issues. (TRDD-SEDTR2J8 known limit)
- 2026-11-04T02:26:05+0100 — column → dev. measured: next/why/roots confirmed; fix in progress
- 2026-11-04T02:40:07+0100 — column → testing. 4c6c06a: 218/218 tests, typecheck 27 baseline
- 2026-11-04T02:40:07+0100 — column → ai_review. 4c6c06a: boxes met; review pending
- 2026-11-04T02:41:56+0100 — column → human_review. AI review done: 4c6c06a reviewed, no defect confirmed; waiting for the USER, with the step-14 question
- 2026-12-03T12:02:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column human_review).
