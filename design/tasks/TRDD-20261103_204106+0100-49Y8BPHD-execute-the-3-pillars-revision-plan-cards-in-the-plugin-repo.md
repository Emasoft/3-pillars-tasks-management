---
trdd-id: 49Y8BPHD
title: Execute the 3-pillars revision-plan cards in the plugin repo (ledger)
column: dev
status: tasked
created: 2026-11-03T20:41:06+0100
updated: 2026-11-04T05:25:58+0100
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

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-04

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

NEXT ACTION: (2026-11-04 05:35; the PREVIOUS NEXT ACTION line below keeps the parked and waiting lists and the USER quotes) TRDD-53GAE0MO still waits for the USER decisions D1-D7. Done this session: YTMZIMXM boxes 44-46 (f0c1b87, follow-up 7fe1b42, rename fe3f7c2; card commits f21353a, 78297be, 69df99d and the next one; YTMZIMXM has 33 boxes after it); 4A7C2Z8B and 6FV4PY3I (d24bb49, both in human_review). WADR21A3's remaining open eht cards (4A7C2Z8B, 6FV4PY3I) clear only when the USER takes both to complete. In progress: KHR08EBL (B2). Bug scan (USER /ultimate-bug-scanner, 2026-11-04 03:49): shell part clean (UBS's 4 SC1091 notes are false positives; shellcheck -x -P SCRIPTDIR exits 0); the whole-tree js module timed out twice (900 s, then 3000 s, 0 files); a per-file js run with a 120 s cap per file is in progress (local, gitignored: reports_dev/ubs/perfile-20261104_050624+0100/summary.tsv); size does not predict the stalls (agent-registry.ts, 2970 lines, 45 s; aid-ledger-authority.ts, 549 lines, and hosts-config.ts, 949 lines, hit the cap; in an earlier single-file probe kinds.ts, 477 lines, took 8 s and trddgrep.mjs, 2228 lines, hit a 600 s cap); not yet rerun to separate a file-specific stall from host load; findings are read from each file's JSON and verified at file:line before any report, and a timed-out file is reported as not scanned. Next in the queue after KHR08EBL: B3 1XHRBNVU, B5 60F1KFYY, B6 CF4H6SBY, C10 with B7 YEQ6XT3E, CCBU7HOP, RXMJ89G6, AWA3FMWF. human_review now also holds D70AP7A0, 4A7C2Z8B and 6FV4PY3I.
PREVIOUS NEXT ACTION (superseded 2026-11-04 05:35 by the line above where they differ): the active work is TRDD-53GAE0MO (USER directive 2026-11-04: move every 3-pillars asset into this plugin). Its plan design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md waits for the USER decisions D1-D7; nothing in its phases P1-P5 starts before the USER approves it. The queue below resumes after it, or in parallel where a card does not touch files the migration changes. USER directives 2026-11-03, verbatim: "fix all the tools issues." the prrdgrep add/edit split (quoted on TRDD-QC1CPVQ5), and the PRRD bootstrap with prrdgrep init (both PRRD quotes on TRDD-H4MWHRP0). Queue, one code worker at a time on src/scripts/trddgrep.mjs (one writer per file): GCHCG10O (move gate, 9ad0aa8 and 1a36f67), PFLTAJEM (its LOCAL-to-PROJECT npt/eht regression, b954175) and SEDTR2J8 (cross-scope parent-trdd, blocked-by and npt refs, 2fa06a4 and e5724bd), all reviewed and in human_review; HQJDM7TH (next, why and roots see a LOCAL card's open PROJECT holdups, 4c6c06a), reviewed and in human_review; QC1CPVQ5 (prrdgrep add creates and edit modifies, 1fa9a2a, plus tests 6a2cd2c; open only: README (waits for TRDD-M6CXTR4L) and the USER high-water decision), H4MWHRP0 (prrdgrep init 07a2d6f, 2a803bc, 60f5500, and its two follow-up defects fixed in 675d67b; known gap: a worktree of a bare repo keeps the worktree folder name; janitor rule text on branch fix/prrd-bootstrap-init at 127926b5, not pushed, never merged: its text is ported into this plugin rules/ in migration plan phase P1; the ~/.claude/rules/governance-trdd-kanban.md edits were made 2026-11-03 23:38 with the USER permission (original kept as .bak-20261103_233825+0100)), FVOUTRK6 (rule span, needs the spec owner), 76GAIRQV (edit bumps updated: by default, 169bbdf, reviewed and in human_review), FVGJ5Q3D (set title announces the rename it stages, b7e88a7, reviewed and in human_review); next: D70AP7A0 (decided: the words of a multi-word search are joined into one pattern, as prrdgrep and specgrep already do), the open YTMZIMXM boxes (verb --help exits 0 with the usage), 4A7C2Z8B and 6FV4PY3I (then WADR21A3 eht clears), then B2 KHR08EBL, B3 1XHRBNVU, B5 60F1KFYY, B6 CF4H6SBY, C10 with B7 YEQ6XT3E, CCBU7HOP, RXMJ89G6, AWA3FMWF. Parked, not tool defects this repo can settle alone: B8 TJ5EON8O and B10 XZ9YG6EU (a USER or supervisor decision on the ai-maestro write paths), B11 4RA6VW47 (live audit), G9VCF4CJ (blocked on TJ5EON8O). Each fix: worker, orchestrator re-runs build, full suite and type-check, commit by pathspec with the card id, one review fork, then the card to human_review. C1: propose ai_review to the supervisor. Waiting for the USER in human_review: GCHCG10O, PFLTAJEM, SEDTR2J8, HQJDM7TH (also its USER question: should next from a LOCAL root rank PROJECT cards, base rule step 14), 76GAIRQV (also its USER question: should edit refuse a card with no updated: field unless --no-bump), FVGJ5Q3D, B1 HDJBEYKP, 39L1CR6B, WADR21A3 (WADR21A3 must not move to complete while its eht is open).

## Card ledger

| card | commit | boxes met, with the proving test | proposed column |
|---|---|---|---|
| C1 TRDD-G8X0AJ8X | 4e44a94 | boxes 36-43 proven, box 44 proven within the limits under Open decisions, by tests in tests/index-location.test.mjs and tests/index-location-gaps.test.mjs (list in the commit message); box 47 proven on C2 (tests/registry.test.mjs); box 46 (publication order) open ; NOT met: prrdgrep/specgrep env same output before and after C1 (in the follow-up); 4e44a94 message overstates closure | dev until the follow-up commit; box 46 needs the J install box or a moved-index test |
| C1 TRDD-G8X0AJ8X | c123db0 | box 44 shared slug function (indexFileFor only; collisionRoots waits for C3), stale/ELOOP/ancestor tests, prrdgrep/specgrep env byte-identical to 1cd9282 (worker-reported) | dev; round 3 landed in 6288664 |
| C1 TRDD-G8X0AJ8X | 6288664 | index-verify --all places each corpus on its own (one stderr line, final exit 2), env ELOOP pinned, localSlugDir home defaults to env.HOME, box 46 proved by two moved-index tests | landed; its per-corpus catch was removed in 7c89f1f |
| C1 TRDD-G8X0AJ8X | b07f5e2 | isInTreeLocal shared by resolveIndex and index-verify --all; --all skips in-tree LOCAL; 8 plan-row tests (62) | landed |
| C1 TRDD-G8X0AJ8X | 7c89f1f | unreachable per-corpus catch deleted; vanished registered corpus pinned (marked missing, others verified); isInTreeLocal home defaults to env.HOME (64 tests) | code complete here pending the registry-backed two-spellings probe; then propose ai_review to the supervisor. Box 44 holds for the index only (collisionRoots waits for C3 TRDD-9N8A11A2; D2 also needs localSlugDir). Commits: 7cb3c7f 849a661 e356d63 6429eac 215246d 4e44a94 c123db0 6288664 b07f5e2 7c89f1f |
| B1 TRDD-HDJBEYKP | 06544f4 | --min-severity (Object.hasOwn vs SEVERITIES) and --rule (each entry vs LINT_RULE_CODES; the refusal lists the valid codes: lint checked by hand, validate by test) exit 2 on an unknown value; lintCorpus add() throws on an unregistered code; tests/filter-flags.test.mjs (73 tests). Smoke: lint and validate on a copy of the ai-maestro corpus (836 cards) and on this corpus raised no unregistered-code error, which covers only the codes those cards trigger; write verbs do not run lintCorpus, and fix was not exercised | human_review (proposed complete; the USER moves it) |
| C1 TRDD-G8X0AJ8X | ea46af3 | two-spellings regression tests (2), symlink cases only: one index line per corpus for a symlinked --design-dir against a registered realpath, and for a symlinked HOME (HEAD run and mutation by the worker; full suite 100/100 on the tree committed as 0fff3dc, which includes ea46af3 unchanged). Not covered: APFS case variants, trailing slash or .. segments, a registry entry spelled differently from --design-dir | probe closed for the symlink cases; ready to propose ai_review |
| B4 TRDD-WADR21A3 | 1015439 | lint, validate, doctor, index-verify, next, roots and env (trddgrep) and show, edit, list, lint, validate and env (prrdgrep, specgrep) refuse an extra token (exit 2); the board and the <pattern> search unchanged on purpose; the parseVerbArgs comment notes the strictFlags case; full suite 125/125, type-check 27 | human_review (proposed complete once eht 4A7C2Z8B and 6FV4PY3I are terminal; the USER moves it) |
| B12 TRDD-39L1CR6B | cb6a744, ee1afd2 | parseEditFlags refuses --expect with --expect-blank on one edit in either order (cb6a744, three CLIs); runPillarEdit refuses an edit object carrying both, before the record lookup (ee1afd2, in-process test that bundles cli.ts with esbuild); multi-edit tests: mixed batch legal, both on edit #1 or edit #2 refused naming that edit; --expect "" alone exits 2, pinned; full suite 116/116, type-check 27 | human_review (proposed complete; the USER moves it) |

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
- 4e44a94 behaviour change not in its message: index-verify looked for an in-tree LOCAL index in the as-typed slug folder; since 215246d no index is built for in-tree LOCAL, and since b07f5e2 index-verify --all skips that layout. Single-corpus index-verify still places the slug path (open, below).
- Registry first-sighting spelling: a corpus first seen by a cwd-started run is stored under its realpath, so a later index-verify --all slugs that spelling (two index paths over time).
- The alias characterization test pins stderr verbatim; any wording edit reddens it.
- C10 site: indexFileFor path.join(slugDir, design, ...) has a literal design segment C10 must parameterise.
- Record, not fix: a read verb in build mode writes design/.gitignore (DD3 by design); tmp+rename edits a 0444 card and detaches a per-file symlink (POSIX; directories survive).
- The host registry was checked for fixture leaks on 2026-11-03: none.
- RESOLVED: card writes now use a frozen copy of the CLI while dist is being rebuilt.
- b07f5e2 also carries the staged renames of 1XHRBNVU and TJ5EON8O with their earlier text (set title renames the file and stages the rename); e8c7da4 brings their current text. Commits now name their paths (git commit -- <paths>).
- Premise checked: plan 5.1 scope table (row for <project>/.claude/local/design, line 464 of the plan copy) says no index is built for the in-tree LOCAL layout after C1.
- Two spellings of one PROJECT corpus under index-verify --all: likely verified once (the as-typed --design-dir came out realpathed), but the 2026-11-03 probe ran under /tmp, which is never registered, so it did not discriminate; a registry-backed probe (fixture under tests_dev/, entry in corpora.json, --all through a symlinked spelling) is pending. Lead: the USER folder printed un-realpathed, so a HOME with a symlink component could list the USER index twice.
- isInTreeLocal and localSlugDir fall back to the real HOME when a fake env has no HOME; making home required would close it.
- The canonical-PRRD arm of the corpus test has no mutation of its own (it shares the requirements/ arm).
- External scan coverage after two rounds: index-db.ts, trdd-store.ts, trdd-vocabulary.ts, edit-guard.ts and kinds.ts still have no usable review (the free model copied inputs over about 25 KB back; trdd-store.ts is over the 90 KB limit). Recorded on TRDD-4RA6VW47.
- 06544f4 message overclaims: "cannot ship unlisted" holds only for a code some run emits (the error fires the first time an unlisted code is emitted), and the orchestrator check covered rule: <literal> sites only (not ternary arms, a line-broken rule:, or codes passed in from other modules).
- The batch-4c commit (subject cites only TRDD-HDJBEYKP) says those card writes ran "under the 06544f4 pre-write lint"; wrong: write verbs do not call lintCorpus, only fix (trddgrep.mjs:538 (at 06544f4), :550 (at 06544f4)) and lint/validate/doctor (:970 (at 06544f4)) do, so the 06544f4 error was exercised by lint and validate only, never by fix.
- cb6a744 message overclaims: "no order of the two flags can reach the write" is true for the CLI parser only until runPillarEdit refuses the pair too; "quietly bypassed" is strong (the blank-line check still applied); the specgrep proof is a worker run.
- ea46af3 message overclaims: "both pass at HEAD" and "entry checked in corpora.json" are worker runs; "no defect" holds for the two symlink shapes only.
- 0fff3dc message overclaims: "each fails under the worker mutations (7/10 and 10/10)" means every test fails under at least one of the two mutations (3 survive the first); "read by hand" covered parseVerbArgs and the edit, set, move and fix sites only; the motivating measurements (fix A B, edit --dry-run) are worker runs.
- Exit-code contract change in 0fff3dc and 1015439: an extra positional, a trailing unknown flag, a valued flag given twice, and a missing positional (was exit 1 "no TRDD") now exit 2. The script sweep is done (see the caller-sweep line below); the prose sweep and the release note (M6CXTR4L) remain before the publish.
- set and append accept a -- token as the value (strictFlags off, for free text): set X field --no-bmup writes "--no-bmup", exit 0. Accepted, because the 3-positional count catches the other typos; to be noted in the parseVerbArgs WHY comment.
- edit --no-bump is a documented no-op (edit never bumps updated:), not a dropped switch; the 0fff3dc review finding on it is rejected for that reason.
- Caller sweep for the 0fff3dc exit-code change (2026-11-03, read-only): no literal verb call and no spawn of a converted verb outside worktrees in the janitor scripts (dispatch.py, trdd_common.py, summarize_previous_session.py, the post-clear hook, external_clear.py, staged_privacy_scan.py, jev_compaction_lane.py: quoted-verb grep, the only hits are git show and prose) or in the ai-maestro files that name trddgrep (comments, and the installer loop that writes the PATH wrappers; PATH resolves trddgrep to ~/.local/bin/trddgrep, a wrapper). jev_compaction_lane.py calls only the bare board, exit 0 or 1 as clean, which 0fff3dc does not change. Not checked: TS array-form spawns elsewhere, tests, and prose (skills, commands, rules) that shows command lines.
- ee1afd2 message overclaims: "88 -> 116 in the suite" credits 28 tests to it; the suite was 100 at 0fff3dc, so ee1afd2 adds 16; the edit #2 test listed in it came with cb6a744. msg19 (d397f3b) states the batch-7 worker results (no exit 2, lint 0) as fact; lint 0 was re-run by the orchestrator, the no-exit-2 claim is the worker report.
- B12 was assigned to 39L1CR6B in the ledger only (25d772a), after B1-B11 were minted; the card title carries no label. The 25d772a subject cites only TRDD-49Y8BPHD although it moves 39L1CR6B and mints 76GAIRQV.
- 1015439 review checks (2026-11-03, orchestrator): next --limit 3 and lint --rule GRAPH-CYCLE --min-severity error exit 0, so valued flags are not counted as extra; in pillar/cli.ts --limit is taken before parseEditFlags and the arity check runs on what is left (read), so specgrep and prrdgrep --limit are not counted either (prrdgrep not run: no PRRD fixture); trddgrep lint --help, lint -h and index-verify --help now exit 2 with the usage line where d397f3b ran the verb (exit 0); specgrep list --help exited 2 before and after. The KNOWN_FLAGS comments on --help and -h in trddgrep.mjs are stale after 1015439. Scripted-caller sweep for prrdgrep and specgrep in the janitor and ai-maestro: comments only. msg21 states the two-word-search measurement (a worker run) as fact.
- The batch-10 worker issued an unintended edit WADR21A3 --at-line 1 --expect x --replace x (exit not recorded); line 1 is ---, and git show 2cbc6c9 shows only the intended WADR21A3 lines changed (orchestrator check), so no change landed and the guard presumably refused it.
- The installed prrdgrep is the ai-maestro copy (lib/pillar/cli.ts): it keeps the fold-into-last-rule bug, has no init and no move gate until the supervising session mirrors 1fa9a2a, 9ad0aa8 and the init commit, or this plugin is published and installed.
- USER decisions open (2026-11-03): (1) the exception, written into the janitor PRRD rule text per the USER directive, to G12.1 "file the missing verb and stop" when prrdgrep has no init (golden, so the USER confirms); (2) which plugin ships the 3-pillars rules (janitor rules/, or a rules/ folder plus SessionStart copy in this plugin), since governance-trdd-kanban.md does not fit the janitor 53,700-byte rules cap; (3) whether to release the janitor branch after this plugin publish; (4) the PRRD never-reuse high-water mark.
- 2026-11-04: the active work is TRDD-53GAE0MO (move every 3-pillars asset into this plugin, USER directive) and its plan design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md, which waits for the USER decisions D1-D6; the queue in NEXT ACTION resumes after it, or in parallel where a card does not touch the files the migration changes.
- 2026-11-04: on the cards minted this session with --author user (39Z8EMI9 confirmed; the B1-B11 cards were minted the same way), assignee: user, created-by: user and approval-judge: user are the author token the CLI required (--author user), not a USER assignment or approval; in mono-agent mode the assignee is the project Claude.

## Approval log

- 2026-11-03T20:41:06+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-03 CORRECTION — this card was filed by the plugin session under the USER order of 2026-11-03 quoted on TRDD-49Y8BPHD; the MANDATE line above was generated by new --author user and is not a separate USER act.

## Open decisions (for the supervisor or the USER)

- LOCAL slug when CLAUDE_PROJECT_DIR names an ANCESTOR of the corpus project: today per-corpus (the corpus project spelling), not per-session as the janitor LOCAL memory is; pinned by the characterization test added in c123db0.
- CLAUDE_PROJECT_DIR unset: the slug comes from the realpath of the working directory, as the janitor (os.getcwd) does; DD14 text says never process.cwd().
- Alias switch (~/Code vs /Volumes): the index rows are rebuilt on every switch of spelling; the plan asks for an explicit accept-or-fix decision on C1.
- Claude Code truncates slugs over 200 characters and appends a hash; neither the plugin nor the janitor reproduces it, so box 44 holds only below that length (cited from janitor tests/test_memory_scopes.py:573-590 by a worker, not re-read).
- On case-insensitive APFS two spellings differing only in case compare unequal (fs.realpathSync), giving a different slug (? INFERRED by a review, not measured).
- Order C10 before C3 and C5 is a session decision that pre-empts the measurement plan 0.2.14 reserves.
- The plugin new verb writes status: tasked, mandate: true and mandated-by: none; check against the ai-maestro lint.
- The 20 plugin-repo cards (this one included) keep created-by, current-owner and mandate fields that claim USER authorship. The CLI accepts user, main-agent@<project-id> or <agent-name>#<agent-uuid>; this corpus has no project-id (no PRRD). Options: add a PRRD with a project-id, use an agent id, or keep user with the CORRECTION lines.
- Single-corpus index-verify on the in-tree LOCAL layout still places the slug path and exits 2 on an unresolvable CLAUDE_PROJECT_DIR, while --all skips the layout; plan row 464 says read verbs answer from the walk. Decide with D1 TRDD-QMM0UIE9 and D2 TRDD-7N3XAFKS.

## Work order

- After C1: B4 WADR21A3 (before C5 and C7 add flags), GCHCG10O (move to complete not refused; a write-gate hole, so first), FVGJ5Q3D, 76GAIRQV, D70AP7A0, B2 KHR08EBL, B5 60F1KFYY (before C7 freezes the board baseline), C10 with B7 YEQ6XT3E (same function), C3, C5, C7, C6, C8; B3 and B6 anywhere; D4 HGBAMGGS then the checkJs card; B8 and B10 parked on a decision; B11 alongside. C1 two-spellings probe passed for the symlink cases (ea46af3).
