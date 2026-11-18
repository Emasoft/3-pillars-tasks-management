---
trdd-id: RUDBD4TC
title: Twenty-one scanner files of 4.7 MB sit in the temporary folder of the user and what makes them is not established
column: complete
status: archived
created: 2026-11-18T13:10:51+0100
updated: 2026-11-18T13:18:43+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:10:51+0100
---

# Twenty-one scanner files of 4.7 MB sit in the temporary folder of the user and what makes them is not established

## Issue

Seen by the main session on 2026-11-18 while looking for what test runs left behind (TRDD-35NF7IIW): the temporary folder of the user (`getconf DARWIN_USER_TEMP_DIR`) holds 21 files named `ubs-commit-*`, 4709034 bytes together (list with sizes and times: `reports_dev/main-verify/ubs-commit-temp-files.txt`). Four of them carry times between 12:54 and 12:57 of that day. The pre-commit hook of this repository, `.githooks/pre-commit`, makes its own file with another name (`ubs-pre-commit.XXXXXX`, line 63) and removes it (lines 81, 87, 109), so by its text it is not the maker. Not established: whether `ubs --staged` itself writes these files and leaves them, or the hook of another repository on this machine does; the contents were not opened.

## Task

1. Compare the times of the 21 files with the commit times of this repository, and make one commit here while watching the folder, to say whether a commit of this repository leaves such a file.
2. If it does, find which step writes it (the hook or the scanner) and stop the leak in the hook, or put it before the USER as a matter for the owner of the scanner.
3. If it does not, record that and close this TRDD: the files belong to other work on this machine.

## Acceptance

- [x] Whether a commit of this repository leaves a `ubs-commit-*` file is stated from a watched commit.
- [x] The leak is stopped, or handed to the USER with the evidence, or shown to be not of this repository.

## Approval log

- 2026-11-18T13:10:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T13:18:43+0100 — COMPLETE by main-agent@3-pillars-tasks-management. two watched commits of this repository left no ubs-commit file while new ones appeared without a commit here, so the files are not of this repository.

## Result (2026-11-18)

RESULT, by the main session. Two commits of this repository were made while the files were counted before and after, with the pre-commit hook in place (`core.hooksPath=.githooks`): commit 37c300b (TRDD files only), 22 files before and 22 after; commit 7d4dc49 (one new `.mjs` file and `package.json`), 23 before and 23 after, and 0 files newer than the start of the commit. Between the first count (21, at about 13:09) and these commits the number rose to 22 and then to 23 at times when this repository made no commit. So in two watched commits this repository left no such file, and new files appear without a commit here: they come from other work on this machine. Not established, and not this repository's to establish: which program makes them. Not seen: whether the hook ran the scanner in those two commits (it is silent on a clean result). Nothing was deleted; the files stay where they are, for the USER or the owner of that other work.
