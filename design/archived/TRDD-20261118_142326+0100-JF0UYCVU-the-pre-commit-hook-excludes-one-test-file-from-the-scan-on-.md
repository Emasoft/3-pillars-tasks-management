---
trdd-id: JF0UYCVU
title: The pre-commit hook excludes one test file from the scan on a measurement taken with an older scanner
column: complete
status: archived
created: 2026-11-18T14:23:26+0100
updated: 2026-12-26T05:49:42+0100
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
approval-datetime: 2026-11-18T14:23:26+0100
implementation-commits: [ccc10f95]
---

# The pre-commit hook excludes one test file from the scan on a measurement taken with an older scanner

## Issue

Seen by the main session on 2026-11-18 while checking whether the bug scanner ran on the files of commit f8f73ab. Two things in `.githooks/pre-commit`, read whole (110 lines):

1. The hook excludes `tests/no-aimaestro-writes.test.mjs` from `ubs --staged`. Its comment says the hang on that file was measured on 2026-11-09 with ubs 5.4.17. The scanner installed now prints "UBS Meta-Runner v5.5.26" (header of the two hand runs kept under `reports_dev/main-verify/4EXJC4GZ-ubs/`). Not measured: whether 5.5.26 still fails to return on that file. While the exclusion stands, every commit that stages that file goes in with it unscanned (the hook announces this each time).

2. The hook prints nothing when the scan exits 0 (no finding) and nothing when it exits 3 (nothing analysable). So a silent commit output cannot tell "scanned, nothing critical" from "nothing to analyse". Met on f8f73ab: its commit output held no hook line, and the main session had to run the scanner by hand on `src/scripts/trddgrep.mjs` and `tests/move-gate.test.mjs` (both exit 0, Critical 0) to have evidence.
CHECKED after the mint (2026-11-18). `git config --show-origin --show-scope --get-all core.hooksPath` prints the global value and the local value `.githooks` from `.git/config`, so this hook is the one git runs in this repository. `ubs`, `timeout` and `gtimeout` resolve in `/bin/sh` with the hook's PATH. The hook is silent in two more cases than point 2 names: when `git rev-parse --git-dir` fails, and during a merge, cherry-pick, revert or rebase (both exit 0 with no output). The two hand runs named in point 2 were one file per run, not the hook's `--staged` mode, and left out `dist/trddgrep.mjs`.

## Task

Measure the installed scanner on `tests/no-aimaestro-writes.test.mjs` alone, under a bound (`gtimeout`). If it returns, remove the exclusion and its comment. If it still does not return, put the version and the date of the new measurement in the comment. Decide whether the hook prints one line on a pass (for example the number of files scanned and "0 critical"), so that a commit output is evidence of a scan.

## Acceptance

- [x] The scan of that file alone with the installed scanner is measured under a bound, and the result is recorded here.
- [x] The exclusion is removed, or its comment names the version and the date of the new measurement.
- [x] The decision on a line printed on a pass is recorded here, and the hook follows it.

## Approval log

- 2026-11-18T14:23:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:49:42+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Hand scans of later commits (2026-11-18)

Since the hook's silence shows no scan, the main session scanned by hand, with ubs 5.5.26 and one file per run, the files of two later commits: the six files of ef5ce18 (`hooks/handoffs/register.ts`, `hooks/handoffs/logic.ts`, `hooks/requirements-drafts/register.ts`, `hooks/real-path.ts`, `hooks/tests/handoffs.test.ts`, `hooks/tests/handoffs-logic.test.ts`) and the one file of 2f38e33 (`tests/move-gate.test.mjs`): each exit 0 with Critical 0. Outputs under `reports_dev/main-verify/inc3-verify/` (files `05-ubs-*`), read whole but for the banner. These runs are not the hook's `--staged` mode.

## Notes

- 2026-12-26: the scan of that file finished in 13 s with ubs 5.5.26 (2026-11-27) and the exclusion ended then, as the comment in the hook says. Decided: a pass prints one line with the number of staged files. The check of this TRDD found that the secrets shield did not run on a clean scan, which is TRDD-1WZMAA99.
