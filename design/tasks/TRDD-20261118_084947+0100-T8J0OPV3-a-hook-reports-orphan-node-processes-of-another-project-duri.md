---
trdd-id: T8J0OPV3
title: A hook reports orphan Node processes of another project during test runs
column: backburner
status: tasked
created: 2026-11-18T08:49:47+0100
updated: 2026-11-20T01:11:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:47+0100
---

# A hook reports orphan Node processes of another project during test runs

## Issue

By the reports of two builders on 2026-11-18, a hook named Node processes with a path of another project as orphaned while they ran `claude plugin validate` and `claude plugin test` on staged copies. The builders did not start them as far as they could tell, and left them alone. Whether the test runs of this repository leave processes behind was not checked.
Further evidence, 2026-11-18, main session: twice, after Bash calls of the main session (one that only read card files and ran `git status`, one that ran `node --test` on one test file), a hook reported 1 Node process (its path under `/private/tmp/llm-ext-broker-bund...`) and 1 `llama-server` helper that had lost their parent and carry no CLAUDE_PID. The first call ran no test and no `claude plugin` command, which points away from this repository's test runs as the source.

## Task

Take a process snapshot before and after one single-file test run and compare them, so that this repository's runs are shown to leave nothing behind.

## Acceptance

- [ ] The two snapshots are compared and the result is recorded; a leftover process of this repository's runs gets its own card.

## Approval log

- 2026-11-18T08:49:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-11-20 (main session): seen twice more while this session ran single test files on main: PIDs 83528 and 10837, both /opt/homebrew/Cellar/node/26.12.1_1/bin/node with a command under /Volumes/EmaUITEK4TBSSD/Code/Age... (another project). Left alone; not started by this session.
