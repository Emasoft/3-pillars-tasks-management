---
trdd-id: PFLTAJEM
title: an npt or eht ref from a LOCAL card to a PROJECT card is reported as childMissing and now blocks the move to complete
column: complete
status: archived
created: 2026-11-04T01:24:17+0100
updated: 2026-12-03T12:02:11+0100
current-owner: user
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T01:24:17+0100
implementation-commits: [b954175]
---

# an npt or eht ref from a LOCAL card to a PROJECT card is reported as childMissing and now blocks the move to complete

## Finding

Review of 1a36f67 (2026-11-04), ? INFERRED, not measured: the TRDD rule lets a LOCAL card cite a PROJECT card in npt or eht. Lint resolves refs through loadTrddGraph(designDir) (src/lib/trdd-graph.ts ~411), and the move gate through findTrdd(designDir) (src/lib/trdd-store.ts ~206); both read one design root. So a LOCAL card whose eht names a PROJECT card would be reported as childMissing, and since 1a36f67 (TRDD-GCHCG10O) its move to complete is refused, even once the PROJECT card is done.

## Done when

- [x] measured on a scratch LOCAL corpus with a PROJECT sibling: lint and move on a LOCAL card whose eht names a PROJECT card (record the output)
Measured 2026-11-04, CONFIRMED (reports_dev/smart-worker/20261104_012956+0100-pfltajem-measure.md): a LOCAL card whose eht names an existing, completed PROJECT card gets lint ERROR GRAPH-CHILD-MISSING (eht names 6AVB9TCJ, which does not exist) and move complete exit 2 (names npt/eht children that resolve to no card), byte-for-byte the shape of a made-up id; the same card citing a completed card in its own root lints clean and completes. This is a regression of 1a36f67 (TRDD-GCHCG10O): the lint false positive became a blocking refusal.
- [x] if confirmed: missingFlockChildren and openFlockChildren callers resolve a ref through the other scope roots the rule allows (LOCAL may cite PROJECT, never the reverse), one lookup shared by lint and move
- [x] tests with mutations: a LOCAL card citing an open PROJECT card is refused as open, a done one is allowed, a PROJECT card citing a LOCAL id is still childMissing
b954175 (2026-11-04): one resolver flockChildLookup (trdd-graph.ts) is used by lint and by the move gate. It looks in the own root first (LOCAL wins on a collision), then in the PROJECT sibling only for a LOCAL root; the sibling comes from kinds.ts projectDesignDirForLocal, which a slug-dir root does not get; sibling nodes are lookup-only. tests/cross-scope-refs.test.mjs has 6 tests with three mutation proofs (reports_dev/smart-worker/20261104_013945+0100-pfltajem-fix.md). Orchestrator run: 202/202 tests, typecheck 27 baseline.
Follow-up (review of b954175): parent-trdd and blocked-by cross-scope refs, and a possible childDerivedFalse on a cross-root eht, are carded as TRDD-SEDTR2J8.

## Approval log

- 2026-11-04T01:24:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T01:24:21+0100 — column → todo. review of 1a36f67
- 2026-11-04T01:25:52+0100 — authority for the move to todo: USER directive 2026-11-03, verbatim: "fix all the tools issues." (min-approval-requirement: none; the move line above named only the review that found it)
- 2026-11-04T01:34:30+0100 — column → verify_assumptions. USER directive 2026-11-03: fix all the tools issues.
- 2026-11-04T01:34:31+0100 — column → plan. USER directive 2026-11-03: fix all the tools issues.
- 2026-11-04T01:34:31+0100 — column → dispatch. USER directive 2026-11-03: fix all the tools issues.
- 2026-11-04T01:34:31+0100 — column → dev. USER directive 2026-11-03: fix all the tools issues.
- 2026-11-04T01:42:34+0100 — column → testing. b954175: 202/202 tests, typecheck 27 baseline
- 2026-11-04T01:42:34+0100 — column → ai_review. b954175: boxes met; review pending
- 2026-11-04T01:48:01+0100 — column → human_review. AI review done: b954175 reviewed, remaining findings carded as TRDD-SEDTR2J8; waiting for the USER
- 2026-12-03T12:02:11+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column human_review).
