---
trdd-id: LC4TOGGQ
title: The pre-commit hook of the janitor repository leaves its scanner report in the temporary folder of the user
column: backburner
status: tasked
created: 2026-11-18T13:28:30+0100
updated: 2026-11-18T13:28:30+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:28:30+0100
---

# The pre-commit hook of the janitor repository leaves its scanner report in the temporary folder of the user

## Issue

Found by the main session on 2026-11-18 while following up TRDD-RUDBD4TC. The temporary folder of the user (`getconf DARWIN_USER_TEMP_DIR`) holds 23 files named `ubs-commit-*`, all of 2026-11-18 between 00:08 and 13:15, between 24 KB and 1.4 MB each, JSON by `file` for the three newest (contents not opened; list with times and sizes: `reports_dev/main-verify/ubs-commit-times.txt`). The name comes from the pre-commit hook of the janitor plugin's own repository: `git-hooks/pre-commit` of janitor 3.9.8 in the plugin cache, line 103, `mktemp "${TMPDIR:-/tmp}/ubs-commit-XXXXXX"`. That hook removes the report on several paths (lines 166 to 193) and, by the files that stay, not on all of them. It is not the hook of this repository (`core.hooksPath` is `.githooks`, whose report has another name and is removed), and the scanner run by hand leaves no such file.

Not established: which path of that hook keeps the file (the hook was searched for the name and for `rm -f`, `trap` and `mktemp`, not read whole), which repository's commits made these 23 files, and whether a file holds anything private from the scanned code.

The hook belongs to another project. Nothing was deleted and nothing was sent to its owner from here.

## Task

Put the observation before the USER, who decides whether it goes to the owner of the janitor plugin and whether the 23 files are removed.

## Acceptance

- [ ] The USER has the observation and the two decisions (route to the owner; the files).

## Approval log

- 2026-11-18T13:28:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
