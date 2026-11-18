---
trdd-id: 35NF7IIW
title: Twenty-three test runs of a builder had no temporary folder of their own and what they left was not checked
column: complete
status: archived
created: 2026-11-18T13:01:33+0100
updated: 2026-11-18T13:12:28+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:01:33+0100
---

# Twenty-three test runs of a builder had no temporary folder of their own and what they left was not checked

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (section Unverified), not checked by anyone: its runs 3 to 25 of `claude plugin test` on staged copies ran with `env -i` and without `TMPDIR`, as the recipe of the brief had it. The builder added `TMPDIR="$ST/tmp"` from run 26 on so that nothing can land in the default temporary folder. Whether the 23 earlier runs left files in the default temporary folder of the machine was not checked. The common rules for workers say never `/tmp`; the recipe written by the main session did not enforce it, and `scripts_dev/hooks-test-one.sh` of the main session has the same gap.

## Task

1. Add `TMPDIR` inside the staged copy to the recipe of the brief template and to `scripts_dev/hooks-test-one.sh`, with a comment that says why.
2. Look once for files the kit leaves in a temporary folder during one run (run one test file with `TMPDIR` set to an empty folder and list it afterwards), and record what is there.

## Acceptance

- [x] The recipe and the script set `TMPDIR` inside the staged copy.
- [x] What one run leaves in its temporary folder is recorded.

## Approval log

- 2026-11-18T13:01:33+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T13:12:28+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both boxes met, the script and the recipe set TMPDIR inside the staged copy and two single-file runs with it left 0 entries in their temporary folder.

## Work done (2026-11-18)

DONE by the main session. (1) `scripts_dev/hooks-test-one.sh` now makes `$ST/tmp` and passes `TMPDIR="$ST/tmp"` to the runner, with a comment that says why, and prints how many entries the run left there (`bash -n` exit 0; changed lines read back). (2) The recipe for future briefs is `docs_dev/briefs/_mod-test-recipe.md` (new; it also holds the wording of TRDD-N4G7N02D); the briefs already sent are left as they were sent. Like the common rules for workers it lives in a gitignored folder (TRDD-WG26MB3Y). (3) WHAT ONE RUN LEAVES: two runs with the fixed script, each one test file alone, exit 0: `debug-log.test.ts` left 0 entries in its temporary folder and `handoffs.test.ts` left 0 entries (outputs `reports_dev/main-verify/hooks-tests-20261118_130741+0100/` and `hooks-tests-20261118_130807+0100/`). The other five test files were not run this way. (4) THE EARLIER RUNS of the main session without `TMPDIR` were 16, counted from the staged copies under `tests_dev/` (7 at 12:48, 1 at 12:54, 1 at 12:55, 7 at 12:58), not 14 as an earlier chat line said. A listing of the top level of `/private/tmp` and of the temporary folder of the user for entries changed between 12:48 and 13:00 shows no entry whose name ties it to the test runner; this is a look by name, after the fact, and does not show that nothing was written and removed. The 23 runs of the builder were not looked at: that listing window does not cover their time. Seen in that listing and not explained: files named `ubs-commit-*` in the temporary folder of the user (TRDD-RUDBD4TC).
