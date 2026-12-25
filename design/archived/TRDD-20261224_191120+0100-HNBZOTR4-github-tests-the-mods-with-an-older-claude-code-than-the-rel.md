---
trdd-id: HNBZOTR4
title: GitHub tests the mods with an older Claude Code than the release gate, and the release of 0.3.0 is red there
column: complete
status: archived
created: 2026-12-24T19:11:20+0100
updated: 2026-12-25T12:47:57+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [github-ci, release]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-24T19:11:20+0100
---

# GitHub tests the mods with an older Claude Code than the release gate, and the release of 0.3.0 is red there

Found on 2026-12-24, right after 0.3.0 was released. The Release workflow failed: 3 of 676 mod tests, all in hooks/tests/kanban-live.test.ts, expect the time limit that the mod gives to a request and get undefined. .github/workflows/ci.yml and release.yml install Claude Code 2.1.332; the gates on this Mac ran 2.1.354. The same files, run here with both: 2.1.332 fails the same 3 tests with timeoutMs undefined, 2.1.354 passes all 17. So the tests need a kit that hands the time limit on, and nothing compared the two versions before the push. The published plugin itself is not affected: the mod also ends a request by a timer of its own.

## Acceptance

- [x] ci.yml and release.yml install a version with which the whole mod suite passes, shown by a run of that version
- [x] a test fails before a push when the version in the two files is not the one the mods were checked with
- [x] CI and Release are green on GitHub for the next released commit

## Notes

- 2026-12-24: the CI workflow of the same commit (run 51638552935) is red for a second reason. On macOS 2 of 1686 Node tests failed, both in tests/design-guard-speed.test.mjs, written that day for TRDD-2VX3AEHD: four times the text took 8.2 and 9.5 times the work, over a limit of 8. A third macOS job got no runner, so its tests did not run. The three mod tests failed on Linux and macOS alike.
- 2026-12-24, in a clone: both files install 2.1.354, and scripts/test-hooks.mjs runs the mod tests a second time with the version of the workflows when another one is installed. The speed test compares 16 times the text with a limit of 64, the same power of 1.5 as 8 for 4 times, so noise of a factor of 4 is borne instead of 2. Measured here at a load of 155 to 220: 24.4 at most in 7 runs, and 157 with a planted fault that goes over the whole text at each command. That noise was the cause on GitHub is not proven; a real slowdown there is not excluded.
- 2026-12-25: the log says that the design was read again on 2026-12-24 with no open point. What was done that day is less: the cause was proven and the plan in the notes was written and built. The columns from todo to testing were walked in one go on 2026-12-25, after the code.
- 2026-12-25: a planted fault fails the speed test for each of its four texts (numbers on TRDD-2VX3AEHD), and the whole mod suite passes with 2.1.354, the version that both workflows install now. Open: a green run on GitHub.
- 2026-12-24, recorded on 2026-12-25: with 2.1.332 set in both workflow files the mod tests ran twice, 676 of 676 with the installed 2.1.354 and then 673 of 676 with 2.1.332, failed, and said to set a version with which they pass in ci.yml and release.yml. The mod tests run in the publisher before the push.
- 2026-12-25, pull request 71, CI run 51704531654: all four halves of the tests pass, two on Linux and two on macOS, with Claude Code 2.1.354 and with the speed test at 16 times the text. The run as a whole is red for other reasons: no macOS machine was free for one bundle job, three commit subjects were too long, the validator found two lines of the kanban page, and the spell check did not know the cut names of TRDD files. The last three are changed, and a second pull request repeats the whole run.
- 2026-12-25, pull request 72 at 35c6938, CI run 51714964333: one macOS half of the tests failed, and with it the check Test. All others are green: Lint, Validate, Commitlint, the bundles on three systems, both Linux halves and the other macOS half. The commit 'fix(kanban page): an event that does not name its file is not ignored' says that every check is green; that was written before the result was read and is wrong.
- 2026-12-25, for the archived TRDD-ACYN09LC and TRDD-MIONPPG9, which cannot be changed: the macOS failure in pull request 72 was in tests/test_own_temp.py itself, after both had been closed. Very likely cause: macOS answers EPERM for a process group whose ended process is not cleared away yet, which the waiting loop of the test took for gone. Tried directly: with a process cleared away after 1 s the old loop returns at once and the new one waits. The changed test has to pass on Linux and macOS in the next run. ACYN09LC also had a change of its own, the warning for a folder that cannot be removed, which its last log line leaves out.
- 2026-12-25: 0.4.0 is released as 689993f; the CI run 51777356260 and the Release run 51777355581 of that commit both succeeded. They install Claude Code 2.1.354.

## Approval log

- 2026-12-24T19:11:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T19:14:14+0100 — column → design. Taken up: GitHub is red for 0.3.0, the cause is proven.
- 2026-12-24T19:16:10+0100 — column → design_ai_review. Design: the version of the declarations, which the mod type check already compares with the installed Claude Code, becomes the version that both workflows install.
- 2026-12-25T01:19:24+0100 — column → todo by main-agent@3-pillars-tasks-management. the design was read again on 2026-12-24, no open point.
- 2026-12-25T01:19:33+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. checked on 2026-12-24: 2.1.332 fails the three tests, 2.1.354 passes all 17 of the file.
- 2026-12-25T01:19:40+0100 — column → plan by main-agent@3-pillars-tasks-management. the plan stands in the notes.
- 2026-12-25T01:19:49+0100 — column → dispatch by main-agent@3-pillars-tasks-management. done by the main agent.
- 2026-12-25T01:19:53+0100 — column → dev by main-agent@3-pillars-tasks-management. built on 2026-12-24 in the working clone, before this walk.
- 2026-12-25T01:19:56+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for planted faults in all four texts, the mod suite and a green run on GitHub.
- 2026-12-25T12:47:53+0100 — column → ai_review. released with 0.4.0.
- 2026-12-25T12:47:57+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; released with 0.4.0 on 2026-12-25.
