---
trdd-id: N5LFRS19
title: Move the card reader blocker graph and next feeder of trddgrep into src lib so the K94 oracle can import them
column: todo
status: tasked
created: 2026-11-18T17:12:12+0100
updated: 2026-11-18T17:37:24+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T17:12:12+0100
---

# Move the card reader blocker graph and next feeder of trddgrep into src lib so the K94 oracle can import them

## Issue
K94 of the kanbangrep plan (TRDD-8ZVBIW66) asks for an oracle that "reads cards through the dist modules and writes nothing". Its worker stopped after step 1 (report `reports_dev/kanbangrep/20261118_170410+0100-K94-oracle.md`, read whole by the main session): `dist/trddgrep.mjs` exports nothing and importing it runs the CLI; the typed card fields (`cardFieldsFrom`, `walkCards`), the open blockers (`outside`, `cardOf`, `done`, `blockers`, `openBlockers`) and the feeder of `next` are script-local in `src/scripts/trddgrep.mjs` (lines 647-700 and 880-920 read by the main session); `src/lib` cannot be imported by plain Node (extensionless imports, `ERR_MODULE_NOT_FOUND`, run by the worker). Of the three options in the report, B is chosen (main session, after the advisor): with A or C the oracle would hold a copy of about 60 lines, so K96-K98 "equal to the oracle" would compare the Rust tool to that copy and prove nothing about trddgrep. The cut is clean: the pieces to move only read (`listTrddFiles`, `parseTrddFile`, `findTrddInSibling`); they depend on the module globals `designDir`, `byId`, `vanished` and `outsideCache`, and none of them sits on the registry write (startup hook, lines 607-620) or on the index and its `.gitignore` (`tryIndex`, `loadGraph`, lines 830-856).
## Task
(0) Remove the dead code of `src/scripts/trddgrep.mjs` first, as its own commit, before the move (user rule for a refactor of a file over 300 lines); step 0 found none, see "Step 0 result". (1) Move those pieces into one module of `src/lib/pillar/` as functions that take the design dir and the card list as parameters; the CLI imports them; `tryIndex`, `loadGraph` and the registry hook keep their behaviour. A pure move: no change of output. (2) Add a library entry to the build that `scripts/kanbangrep-oracle.mjs` can import; update what enumerates `dist/` (`scripts/check-dist.mjs`, the bundle tests); re-run the import walk of TRDD-6B56F0OZ and record there what the fourth bundle changes. (3) Proof of the move: the `dist/trddgrep.mjs` of HEAD before the change against the new build, on a copy of `design/` with a temporary HOME, Node pinned by path and `--no-index`, for every verb that uses the moved code; anything short of byte-identical rejects the move.
## Acceptance
- [x] The dead code of `src/scripts/trddgrep.mjs` is looked for and, if any is found, removed in its own commit, and the single test files that run the CLI still pass (step 0 found none; see "Step 0 result").
- [ ] The card reader, blocker graph and next feeder live in one module of `src/lib/pillar/`, the CLI imports them, and the outputs of every verb that uses them are byte-identical before and after, on a copy of `design/` with `--no-index`.
- [ ] A library bundle under `dist/` exposes them, importing it runs no CLI and writes nothing, and `scripts/check-dist.mjs` and the bundle tests know it.
- [ ] The effect of the fourth bundle on the import walk of TRDD-6B56F0OZ is recorded there.

## Approval log

- 2026-11-18T17:12:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Checks behind the cut, read by the main session (2026-11-18)

The sentence "The cut is clean" in the Issue section was written after reading only `src/scripts/trddgrep.mjs` lines 640-700 and 855-925; it was checked afterwards, the same day, by reading: `listTrddFiles`, `parseTrddFile`, `findTrdd`, `findTrddAcrossRoots` and `findTrddInSibling` (`src/lib/trdd-store.ts` 179-240 and 324-349) call only `listDocuments`, `readDocument` (`src/lib/pillar/store.ts` 149 and 176), `projectDesignDirForLocal` (`src/lib/pillar/kinds.ts` 447) and each other; `store.ts` and `kinds.ts` hold no write call at all (grep for writeFileSync, renameSync, mkdirSync, appendFileSync, rmSync, unlinkSync, atomicWriteSync); the write calls of `trdd-store.ts` (lines 651-1052) sit in `editTrdd`, the move and rename helpers and `editAt`, which none of the readers calls; the `next` feeder (`trddgrep.mjs` 1156-1180) only maps cards for `readyQueueFrom` (`src/lib/trdd-doctor.ts` 1802-1842), whose body holds no `fs` or write call. NOT read: the body of `tryIndex` (830-854), which stays in the CLI unchanged; the bodies of `listDocuments` and `readDocument` beyond the grep. The plan rows that the reading tool elided (errors 6-23, assumptions A12-A32) were covered only by a search of the whole plan for "oracle", "in-process" and "dist" (8 hits, each line read): none says more about what "dist modules" means.

## Step 0 dispatch (2026-11-18)

The brief of step 0 is `docs_dev/briefs/N5LFRS19-step0-dead-code-brief.md` (gitignored scratch; this TRDD holds what it rests on). Baselines for the proof, measured by the main session on the tree of 2272fe7 (e85901d changed design files only; `src/scripts/prrdgrep.mjs` and `specgrep.mjs` name trddgrep only in comments and import nothing from it): `tests_dev/n5lfrs19/baseline-trddgrep.mjs` is `git show HEAD:dist/trddgrep.mjs` saved at 2272fe7, sha256 8d8ec102c3d74bf2ccee94bb2e744d57cb754d6b6ccfdcbbc5360652eb574755, the same as `dist/trddgrep.mjs`; `dist/prrdgrep.mjs` 34de8184b374e0f725c8516b8335efb3c0207e62a19143c9f14663012fe19f1d; `dist/specgrep.mjs` 7ada42d14a2d4de7704d37541d99f9a2ac3123f318ac1cfae1d4f42e57365ce9. The step: a parity harness `scripts_dev/n5lfrs19-parity.sh` (a copy of `design/`, mtimes and inodes compared, a fresh HOME per bundle, Node by absolute path, `--no-index`, the board, porcelain, a column, next, roots, why, unblocks and show on 5 ids, a search, lint and validate, compared call by call), a self-check of the baseline against itself, a rebuild BEFORE any change to show the build is deterministic, the removal, parity of the new trddgrep bundle against the baseline, prrdgrep and specgrep byte-identical, six single test files (priority-order, cross-scope-refs, filter-flags, positional-args, trddgrep-unparsed-omission, end-of-options) and the type-check against its 27-error baseline.

## Step 0 result (2026-11-18)

No dead code was found in `src/scripts/trddgrep.mjs`, and nothing was removed. The worker's report is `reports_dev/sonnet-worker/20261118_172918+0100-N5LFRS19-step0.md` (private). The search was tsc with `noUnusedLocals`, `noUnusedParameters` and `allowUnreachableCode: false` on the file, with a probe showing that the check fires on unused imports, constants, functions and write-only variables, plus a count of every declared name. Unused exports of `src/lib/`, impossible conditions and stale set entries were not searched. The dead exports of the bundle stay with TRDD-XZ9YG6EU. The first box was reworded to "looked for and, if any is found, removed" and ticked, because a removal commit cannot exist when nothing is dead.
Checked by the main session: `src/scripts/trddgrep.mjs` sha256 2ef587e5f26dfa8eef69c57ef38e0651292888957bc52e11f2910b015df87510 and all three `dist/` bundles have the baseline hashes after the worker ended (so the rebuild before any change was deterministic and nothing was changed); the parity logs `self-check5.log` (baseline against itself) and `step0d.log` (baseline against `dist/trddgrep.mjs`) each read "snapshot: unchanged (403 entries)" and "total: 23 calls, 0 different"; `NO_COLOR` occurs in none of `src/scripts/trddgrep.mjs`, `prrdgrep.mjs`, `specgrep.mjs`. Reported by the worker and not rerun by the main session: the six single test files (2, 22, 9, 30, 12 and 9 tests, 0 fail), the type-check (27 baseline errors, no new one), and the sensitivity run (baseline against `dist/prrdgrep.mjs`, 23 of 23 calls different).
The parity harness is `scripts_dev/n5lfrs19-parity.sh` (gitignored, so git cannot restore it; sha256 3a5b0b9535503a3aeac61682853e877a65c25d149f639f87e5339d30a8df3c67, 6018 bytes). It needs macOS `/usr/bin/stat -f`, strips ANSI escapes only when it picks the 5 ids, and compares raw bytes. Its ids were 4CMN5E0B, SODNXZNY, N1WOZXB3, DTCZQXNH and WYTB5TM5. Because the step-0 bundle equals the baseline byte for byte, step 0's parity run proves only that the harness works, and step 1 is the first real proof.
Findings of the worker: the unused import of `parseDecisionBlocker` and the colour printed under `NO_COLOR=1` are already boxes of TRDD-YTMZIMXM; the unused import of `TERMINAL_DONE` in `src/lib/trdd-store.ts:32` got its own TRDD, TRDD-MBN9PI4J. Rejected: the claim that `tldr structure` shows line numbers 6 to 10 lines off. Its JSON gives `line_start` from the leading comment and `definition_line` at the declaration, and `definition_line` equals the line `grep -n` gives for `optionsEnd` (108), `takeSwitch` (114) and `tryIndex` (830).
