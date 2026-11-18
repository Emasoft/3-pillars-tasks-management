---
trdd-id: 35NF7IIW
title: Twenty-three test runs of a builder had no temporary folder of their own and what they left was not checked
column: backburner
status: tasked
created: 2026-11-18T13:01:33+0100
updated: 2026-11-18T13:01:33+0100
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

- [ ] The recipe and the script set `TMPDIR` inside the staged copy.
- [ ] What one run leaves in its temporary folder is recorded.

## Approval log

- 2026-11-18T13:01:33+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
