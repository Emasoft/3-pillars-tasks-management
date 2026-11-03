---
trdd-id: 49Y8BPHD
title: Execute the 3-pillars revision-plan cards in the plugin repo (ledger)
column: dev
status: tasked
created: 2026-11-03T20:41:06+0100
updated: 2026-11-03T20:41:06+0100
current-owner: user
created-by: user
task-type: feature
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T20:41:06+0100
---

# Execute the 3-pillars revision-plan cards in the plugin repo (ledger)

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-03

USER order (2026-11-03, verbatim): "the start to do it. complete all TRDDs and identify all errors and potential issues."

Scope: the derived cards of TRDD-7KY62GNB (ai-maestro corpus, `<ai-maestro>/design/tasks/`) whose code lands in this repository, plus a defect hunt over this repository.

WRITER PROTOCOL (unchanged): this session makes no writes in the ai-maestro repository; the cards there are recorded by the supervising ai-maestro session. The progress of each card (commit sha, boxes met with the proving test, proposed column) is recorded HERE until the supervisor or the USER records it on the card.

Questions asked 2026-11-03 by AskUserQuestion, unanswered after 300 s; the reversible default is taken until the USER answers:
1. Who writes the ai-maestro cards while the supervisor is not running. Default: nobody; this ledger holds the record.
2. Should npm test run the better-sqlite3 install script (TRDD-2WMZFP1T). Default: behaviour unchanged; that box stays open.
3. Work in other repositories (J TRDD-UFQUF21L in the janitor repo, D3 TRDD-98SYFA1K in the ai-maestro server, the server-copy halves of C5 and C10). Default: none, and no GitHub issue is filed (outward-facing).
4. Janitor proposal TRDD-V77D8U7G (.npmrc supply-chain keys). Default: untouched and untracked.

Cannot be completed from this repository (stated up front): C9 TRDD-B3X4SE8A (USER ruling 3: after the publish and the user-scope install); D2 TRDD-7N3XAFKS and E TRDD-SQG3WBX8 (gated on J and on the publish); J TRDD-UFQUF21L (janitor repository); D3 TRDD-98SYFA1K (ai-maestro server); the server-copy halves of C5 and C10 (supervising session); the first publish (USER-triggered).

Order (session decision 2026-11-03, advisor-reviewed): copy plan 0.2.13 into design/specs/proposals/, then the open boxes of C1 TRDD-G8X0AJ8X, then C10 TRDD-0ZCS7AHD, C3 TRDD-9N8A11A2, C5 TRDD-D9VQWLCS, C7 TRDD-P4EWBVJM, C6 TRDD-GJ8BIJDJ, C8 TRDD-TM0D79MZ; D4 TRDD-HGBAMGGS at any point; D1 TRDD-QMM0UIE9 after C8. Why C10 before C3 and C5: its config module is read by collisionRoots (C3) and corpusRootFor (C5), so building C3 and C5 on a hard-coded design folder name would be reworked.

Baseline at 215246d (measured 2026-11-03): 37 of 37 tests pass (node --test under Node 22.23.4, npm test not run); typecheck exits 0 against a 27-error baseline (all type-only imports of 8 type modules never lifted from ai-maestro: json-patch, ledger, team, host, user, agent-auth, amp, marketplace); dist/ is byte-identical to a fresh build of src/; all 64 src files are in the bundle closure.

NEXT ACTION: copy plan 0.2.13, then C1.

## Card ledger

| card | commit | boxes met, with the proving test | proposed column |
|---|---|---|---|

## Issues found

- src/lib/pillar/index-decision.ts:21 comment mentions `.db.lock` (stale per the previous handoff; to verify).
- The plan copy (a document of the supervising session) still describes the retired `pillar-index` / `pillarIndexDirFor` layout in 13 lines; flagged, not edited here.
- C1 card box (line 36 on 2026-11-03) names the ignore line `project_scope_index_3ps.db*`; the code writes `*_index_3ps.db*` (plan 0.2.12 DD2). For the supervisor to reconcile.
- C2 card box (line 41 on 2026-11-03) says a write verb marks a vanished corpus missing; the implemented ruling is that only index-verify does (test: a write verb does NOT mark a vanished corpus missing). For the supervisor to reconcile.
- The subject of commit 054681b says plan 0.2.9; the copy it commits is 0.2.12.
- Three untracked .DS_Store files; .DS_Store is not in .gitignore.

## Approval log

- 2026-11-03T20:41:06+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
