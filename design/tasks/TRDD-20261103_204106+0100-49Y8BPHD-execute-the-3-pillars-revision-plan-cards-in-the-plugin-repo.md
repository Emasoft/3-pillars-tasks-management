---
trdd-id: 49Y8BPHD
title: Execute the 3-pillars revision-plan cards in the plugin repo (ledger)
column: dev
status: tasked
created: 2026-11-03T20:41:06+0100
updated: 2026-11-03T21:12:38+0100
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
2. Should npm test run the better-sqlite3 install script (TRDD-2WMZFP1T). Default: the code is unchanged and this session does not run npm test (it runs the tests with node --test directly); that box stays open.
3. Work in other repositories (J TRDD-UFQUF21L in the janitor repo, D3 TRDD-98SYFA1K in the ai-maestro server, the server-copy halves of C5 and C10). Default: none, and no GitHub issue is filed (outward-facing).
4. Janitor proposal TRDD-V77D8U7G (.npmrc supply-chain keys). Default: untouched and untracked.

Cannot be completed from this repository (stated up front): C9 TRDD-B3X4SE8A (USER ruling 3: after the publish and the user-scope install); D2 TRDD-7N3XAFKS and E TRDD-SQG3WBX8 (gated on J and on the publish); J TRDD-UFQUF21L (janitor repository); D3 TRDD-98SYFA1K (ai-maestro server); the server-copy halves of C5 and C10 (supervising session); the first publish (USER-triggered).

Order (session decision 2026-11-03, advisor-reviewed): copy plan 0.2.13 into design/specs/proposals/, then the open boxes of C1 TRDD-G8X0AJ8X, then C10 TRDD-0ZCS7AHD, C3 TRDD-9N8A11A2, C5 TRDD-D9VQWLCS, C7 TRDD-P4EWBVJM, C6 TRDD-GJ8BIJDJ, C8 TRDD-TM0D79MZ; D4 TRDD-HGBAMGGS at any point; D1 TRDD-QMM0UIE9 after C8. Why C10 before C3 and C5: its config module is read by collisionRoots (C3) and corpusRootFor (C5), so building C3 and C5 on a hard-coded design folder name would be reworked.

Baseline at 215246d (measured 2026-11-03): 37 of 37 tests pass (node --test under the Node 22 picked by scripts/find-node.sh, npm test not run); typecheck exits 0 against a 27-error baseline (all type imports of 8 type modules never lifted from ai-maestro: json-patch, ledger, team, host, user, agent-auth, amp, marketplace; hosts-config.ts:14 is a plain import used only as types, the rest are import type); dist/ is byte-identical to a fresh build of src/; all 64 src files are in the bundle closure.

NEXT ACTION: commit the C1 review follow-ups (one shared LOCAL slug function used by indexFileFor ONLY; the other slug sites are listed for C3, C5 and C10; narrowed catch; ancestor characterization; pre-C1 env comparison), then the B-cards that must precede C7 (B5), then C10.

## Card ledger

| card | commit | boxes met, with the proving test | proposed column |
|---|---|---|---|
| C1 TRDD-G8X0AJ8X | 4e44a94 | boxes 36-43 proven, box 44 proven within the limits under Open decisions, by tests in tests/index-location.test.mjs and tests/index-location-gaps.test.mjs (list in the commit message); box 47 proven on C2 (tests/registry.test.mjs); box 46 (publication order) open ; NOT met: prrdgrep/specgrep env same output before and after C1 (in the follow-up); 4e44a94 message overstates closure | dev until the follow-up commit; box 46 needs the J install box or a moved-index test |

## Issues found

- RESOLVED 4e44a94: the index-decision.ts comment no longer names a .db.lock file (index-build.ts:82, the SQLite write lock is the build lock).
- The plan copy (a document of the supervising session) still describes the retired `pillar-index` / `pillarIndexDirFor` layout in 13 lines; flagged, not edited here.
- C1 card box (line 36 on 2026-11-03) names the ignore line `project_scope_index_3ps.db*`; the code writes `*_index_3ps.db*` (plan 0.2.12 DD2). For the supervisor to reconcile.
- C2 card box (line 41 on 2026-11-03) says a write verb marks a vanished corpus missing; the implemented ruling is that only index-verify does (test: a write verb does NOT mark a vanished corpus missing). For the supervisor to reconcile.
- The subject of commit 054681b says plan 0.2.9; the copy it commits is 0.2.12.
- Four untracked .DS_Store files; .DS_Store was not in .gitignore (fixed in the commit that adds this line).
- design/.gitignore line *_index_3ps.db* has no leading slash, so any file under design/ whose name contains _index_3ps.db is ignored (low).
- TRDD-HDJBEYKP lint and validate filters read a typo as a clean corpus
- TRDD-KHR08EBL set blocked-by empty on a blocked card is accepted though lint flags it
- TRDD-1XHRBNVU a failed git status makes the index treat every tracked card as unchanged
- TRDD-WADR21A3 positional arguments are read from fixed argv slots
- TRDD-60F1KFYY board sorts priority as text
- TRDD-CF4H6SBY nested code fences invert the body fence state
- TRDD-YEQ6XT3E env and the build disagree when the PROJECT index is already tracked
- TRDD-TJ5EON8O the plugin CLI can still write ai-maestro state through archive under AID_AUTH
- TRDD-CZHZH4S4 the type-check skips the CLI scripts, nothing lints, nothing ties dist to src
- TRDD-XZ9YG6EU about 150 exports are dead in the bundle
- TRDD-4RA6VW47 files the defect scan never covered
- 4e44a94 behaviour changes not in its message: an in-tree LOCAL index under the old realpath slug is now an orphan nothing verifies; env prints a different index= line for in-tree LOCAL.
- Registry first-sighting spelling: a corpus first seen by a cwd-started run is stored under its realpath, so a later index-verify --all slugs that spelling (two index paths over time).
- The alias characterization test pins stderr verbatim; any wording edit reddens it.
- C10 site: indexFileFor path.join(slugDir, design, ...) has a literal design segment C10 must parameterise.
- Record, not fix: a read verb in build mode writes design/.gitignore (DD3 by design); tmp+rename edits a 0444 card and detaches a per-file symlink (POSIX; directories survive).
- Real ~/.claude/3-pillars/corpora.json checked 2026-11-03: one entry, this repo design/; no fixture leak.
- The 2026-11-03 ledger edits and lint ran against a dist that another worker was mutation-building; low risk, diff checked.

## Approval log

- 2026-11-03T20:41:06+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Open decisions (for the supervisor or the USER)

- LOCAL slug when CLAUDE_PROJECT_DIR names an ANCESTOR of the corpus project: today per-corpus (the corpus project spelling), not per-session as the janitor LOCAL memory is; a characterization test is being added (pending the C1 follow-up commit).
- CLAUDE_PROJECT_DIR unset: the slug comes from the realpath of the working directory, as the janitor (os.getcwd) does; DD14 text says never process.cwd().
- Alias switch (~/Code vs /Volumes): the index rows are rebuilt on every switch of spelling; the plan asks for an explicit accept-or-fix decision on C1.
- Claude Code truncates slugs over 200 characters and appends a hash; neither the plugin nor the janitor reproduces it, so box 44 holds only below that length (cited from janitor tests/test_memory_scopes.py:573-590 by a worker, not re-read).
- On case-insensitive APFS two spellings differing only in case compare unequal (fs.realpathSync), giving a different slug (? INFERRED by a review, not measured).
- Order C10 before C3 and C5 is a session decision that pre-empts the measurement plan 0.2.14 reserves.
- The plugin new verb writes status: tasked, mandate: true and mandated-by: none; check against the ai-maestro lint.
