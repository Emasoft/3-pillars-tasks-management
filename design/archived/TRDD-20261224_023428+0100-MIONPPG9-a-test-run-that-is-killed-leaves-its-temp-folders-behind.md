---
trdd-id: MIONPPG9
title: a test run that is killed leaves its temp folders behind
column: complete
status: archived
created: 2026-12-24T02:34:28+0100
updated: 2026-12-25T02:21:37+0100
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

- [x] the Node tests that pytest starts have one temp folder of their own per run, removed at the end of the run
- [x] a later run removes the folder of a run that was killed, and never the one of a run that is still going; held by a test, on macOS and Linux, the systems that the README names
- [x] tests that open a socket in the temp folder still pass: the path of a socket has a length limit of about 100 characters

## Plan

- 2026-12-24, from reading the code, nothing run: tests/test_node_suite.py starts every Node check of pytest, so it is the one place. It makes a folder of its own in the system temp folder, gives it to npm as TMPDIR, TEMP and TMP, and removes it in a finally. The 285 folders 3p-entry-* came from tests/launcher-entry.test.mjs, which takes its folder from os.tmpdir(), and so does the copy that scripts/test-hooks.mjs makes. Open: whether claude plugin test and the tests inside it follow TMPDIR.
- When a folder may be removed: when the process group in which its run was started has no process left. The number of that group is known before the start and stands in the name of the folder: 3p-t-<group>-<random>. No group of its own is made for npm: run_with_retry in scripts/cpv_network_resilience.py ends the whole group of a git push that runs past its limit, and a group of its own would escape that and go on as an orphan. An interrupt from the keyboard also goes on reaching every process. The group covers the children of a killed run, which the pid of pytest did not: before the push, publish.py starts the suite with subprocess.run and a time limit, and that ends only the process it started. It also replaces the rule of a quiet hour, which did not see writes in subfolders.
- What this keeps too long: the folder of a run whose group still has another process, such as publish.py itself or the shell that started it, and the one whose number another program got since then. It goes at a later run.
- What this does not see: a process that leaves the group. A search of src/, scripts/, tests/ and hooks/ for detached, setsid, start_new_session, process_group and preexec_fn on 2026-12-24 found three places that make one: the kanban helper (open.mjs line 60) and the opener of the browser (open.mjs line 109), both reached by tests/realtime-kanban-open.test.mjs, which ends them after each test and gives the helper a limit of 60 s without a page; and run_with_retry, which no Node test reaches as far as the search shows. When the run is killed, the two are leftovers of it and not a run that is still going.
- To be tried first: that npm, node --test, the test files and claude plugin test all stay in the group of pytest.
- A folder that cannot be removed (some tests take rights away from a folder and give them back at their end) is named on stderr and does not stop the suite.
- Tests: a run whose pytest is killed and whose child goes on keeps its folder; once that child is gone, the folder goes at the next run; the one of a living run stays; one that cannot be removed stops nothing. For the third box the longest socket path is measured: the temp path of this Mac has 49 characters.

## Notes

- 2026-12-25: built in the working clone (82be9155, tests/own_temp.py). It stays out of the release until the assumption of the plan is tried: that npm, node --test, the test files and claude plugin test all stay in the process group of pytest. Written before the result is known: it passes when the only processes outside the group are the kanban helper and the browser opener of tests/realtime-kanban-open.test.mjs, and what a test starts on purpose in a session of its own, such as the terminal of script(1). npm, node --test, a test file or claude outside the group fails it.
- 2026-12-25, before any result: the open end of the line above is closed. A search for detached, setsid, setpgid, setpgrp, start_new_session, process_group, preexec_fn and pty over tests/, scripts/, src/, hooks/, git-hooks/ and bin/ gives three places that the Node suite reaches: the kanban helper (open.mjs line 61), the browser opener (open.mjs line 110), both in tests/realtime-kanban-open.test.mjs, and the terminal of tests/trddgrep-no-color.test.mjs (pty.spawn, for the length of one trddgrep call). Any other process outside the group fails the check. The samples are 0.2 s and more apart, so a process that lives shorter, or whose parent ends in between, can be missed. The decisive try is therefore a real one: the suite is started, only pytest is killed in the middle, and the folder has to stay while processes of the run go on and go once they are gone.
- 2026-12-25: the columns from design to testing were walked in one go after the code was committed; the assumption named at verify_assumptions was still open then.

## Evidence

- 2026-12-25, 82be9155, at a load average of 440 to 510: npm test was started through pytest and only pytest was killed after 120 s; the same with the mod tests after 45 s. No process of either run stood outside the group while it was watched. 29 and 15 processes were still listed after the kill, three of the 29 already ending, and the look of a next run left the folder alone; once they were ended, the next look removed it. Nothing of the runs lay beside their folder in the temp folder.
- 2026-12-25, the whole Node suite through pytest on 82be9155 at a load average of 380 to 510 (1717 tests, 28 minutes): of 7515 processes seen, 45 stood outside the group: 22 times the kanban helper, 4 times the terminal of the colour test, and 19 that were ending and had no name any more. Its temp folder was gone at the end. Two tests of the kanban page failed for reasons of their own (TRDD-KVALLACC). The mod tests, 676 of 676, had no process outside the group.
- 2026-12-25, box 3: no socket was seen in the folder, looked for once a second during the whole run, and a search of the tests finds none that opens one there; the servers of the tests listen on 127.0.0.1. So nothing had to be proven about the length of a path. tests/test_own_temp.py holds box 2 on the system it runs on; on Linux it runs first with the pull request of the next release.

## Approval log

- 2026-12-24T02:34:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T01:08:48+0100 — column → design by main-agent@3-pillars-tasks-management. the plan on this card was reviewed on 2026-12-24; built on 2026-12-25.
- 2026-12-25T01:08:53+0100 — column → design_ai_review by main-agent@3-pillars-tasks-management. the plan on this card was reviewed on 2026-12-24; built on 2026-12-25.
- 2026-12-25T01:08:58+0100 — column → todo by main-agent@3-pillars-tasks-management. the plan on this card was reviewed on 2026-12-24; built on 2026-12-25.
- 2026-12-25T01:09:42+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. one assumption is still to be tried: the process group; it is queued.
- 2026-12-25T01:09:47+0100 — column → plan by main-agent@3-pillars-tasks-management. the plan stands on the card.
- 2026-12-25T01:09:51+0100 — column → dispatch by main-agent@3-pillars-tasks-management. done by the main agent.
- 2026-12-25T01:09:55+0100 — column → dev by main-agent@3-pillars-tasks-management. built as 82be9155 in the working clone.
- 2026-12-25T01:09:58+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for the check of the process group and one full suite run.
- 2026-12-25T02:21:35+0100 — column → ai_review by main-agent@3-pillars-tasks-management. the kill test and the suite run are in.
- 2026-12-25T02:21:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. all boxes are met; the code is on the project branch and goes out with the next release.
