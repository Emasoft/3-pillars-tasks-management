---
trdd-id: MIONPPG9
title: a test run that is killed leaves its temp folders behind
column: backburner
status: tasked
created: 2026-12-24T02:34:28+0100
updated: 2026-12-24T18:15:15+0100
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
- [ ] a later run removes the folder of a run that was killed, and never the one of a run that is still going; held by a test, on macOS and Linux, the systems that the README names
- [ ] tests that open a socket in the temp folder still pass: the path of a socket has a length limit of about 100 characters

## Plan

- 2026-12-24, from reading the code, nothing run: tests/test_node_suite.py starts every Node check of pytest, so it is the one place. It makes a folder 3p-t-<random> in the system temp folder, gives it to npm as TMPDIR, TEMP and TMP, and removes it in a finally. The 285 folders 3p-entry-* came from tests/launcher-entry.test.mjs, which takes its folder from os.tmpdir(), and so does the copy that scripts/test-hooks.mjs makes. Open: whether claude plugin test and the tests inside it follow TMPDIR.
- When a folder may be removed: when no process of its run is left. npm is started as the leader of a process group of its own, and its number is written into a file in the folder right after the start, because the folder has to be there before npm. The next run asks the system whether the group still has a process. That covers the children of a killed run, which the pid of pytest did not: publish.py starts the suite with subprocess.run and a time limit, and that ends only the process it started. It replaces the rule of a quiet hour, which did not see writes in subfolders. When pytest itself ends or is interrupted, it ends the group, because an interrupt from the keyboard no longer reaches it. Limits: a process that a test puts in a group of its own is not seen. A search of tests/, hooks/tests/ and scripts/ found one: the kanban helper that tests/realtime-kanban-open.test.mjs starts through open.mjs. It ends with its test, and when the run is killed it is a leftover, no run that is still going, and ends by itself 10 minutes after its page is closed. Also, a number that another program got since then keeps the folder until later, and so does a folder without a number in it, which is removed only when it is a day old. Windows has no such groups: there nothing is removed by a later run. To be tried first: that npm, node --test and the test files all stay in the group.
- A folder that cannot be removed (some tests take rights away from a folder and give them back at their end) is named on stderr and does not stop the suite.
- Tests: a run whose pytest is killed and whose child goes on keeps its folder; once that child is gone, the folder goes at the next run; the one of a living run stays; one that cannot be removed stops nothing; a folder without a number stays while it is new and goes when it is a day old. For the third box the longest socket path is measured: the temp path of this Mac has 49 characters.

## Approval log

- 2026-12-24T02:34:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
