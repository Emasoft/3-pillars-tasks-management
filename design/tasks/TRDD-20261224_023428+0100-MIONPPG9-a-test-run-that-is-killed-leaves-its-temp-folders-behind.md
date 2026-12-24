---
trdd-id: MIONPPG9
title: a test run that is killed leaves its temp folders behind
column: backburner
status: tasked
created: 2026-12-24T02:34:28+0100
updated: 2026-12-24T17:50:14+0100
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
approval-datetime: 2026-12-24T02:34:28+0100
---

# a test run that is killed leaves its temp folders behind

## Problem

Left open on TRDD-6SLD3M9N: a test run that is killed cannot run its `after` hooks, so its temp folders stay. On 2026-12-24 the user temp folder of this machine held 285 folders named 3p-entry-*, all from the hours in which release runs were stopped on 2026-12-23. The two complete suite runs of 2026-12-24 left none. The publisher kills a suite that runs past its time limit, so this happens on a slow machine without anybody stopping it.

## Acceptance

- [ ] the Node tests that pytest starts have one temp folder of their own per run, removed at the end of the run
- [ ] a later run removes the folder of a run that was killed, and never the one of a run that is still going; held by a test
- [ ] tests that open a socket in the temp folder still pass: the path of a socket has a length limit of about 100 characters

## Plan

- 2026-12-24, from reading the code, nothing run: tests/test_node_suite.py starts every Node check of pytest, so it is the one place. It makes a folder 3p-t-<pid of pytest> in the system temp folder and gives it to npm as TMPDIR, TEMP and TMP (102 test files take their folder from os.tmpdir()), and removes it in a finally. Before that it removes each 3p-t-<pid> folder whose process no longer exists. When the number has been given to another program, the folder stays until a later run: the error is on the safe side. The name adds 10 characters or so to a temp path of 49 on this Mac; the third box has to measure the longest socket path. A test starts a run in a child process, kills it, and checks that the next run removes that folder and leaves the one of a process that is alive.

## Approval log

- 2026-12-24T02:34:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
