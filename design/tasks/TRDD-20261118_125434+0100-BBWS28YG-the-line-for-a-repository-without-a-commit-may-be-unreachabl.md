---
trdd-id: BBWS28YG
title: The line for a repository without a commit may be unreachable in the handoff rules
column: backburner
status: tasked
created: 2026-11-18T12:54:34+0100
updated: 2026-11-18T12:54:34+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:54:34+0100
---

# The line for a repository without a commit may be unreachable in the handoff rules

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 6), read, not run: `hooks/handoffs/logic.ts` renders "The repository has no commit." for an empty list of commits, but the wiring gets its list from `git log`, and in a repository with no commit `git log` is expected to exit non-zero. Such a project would then get the line for a failed git call, and the line for an empty repository would never be written. Not run: what `git log -n 10` exits with in a repository with no commit, through `$.process.run`.

## Task

1. Run `git log -n 10 --format=%h%x09%s` in a fresh repository with no commit, in a temporary folder that the check makes, and record exit code and stderr.
2. If it exits non-zero, make the wiring tell "no commit yet" from "git failed" (by the stderr text of that one case, or by a second cheap call), with a test; or remove the unreachable line and say so.

## Acceptance

- [ ] The exit code of the empty-repository case is recorded from a run.
- [ ] A handoff written in a repository with no commit says so, shown by a test, or the line is removed.

## Approval log

- 2026-11-18T12:54:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
