---
trdd-id: 2VX3AEHD
title: four more mod tests fail by the clock of a loaded machine and stop a release
column: complete
status: archived
created: 2026-12-24T02:59:41+0100
updated: 2026-12-25T12:48:52+0100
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
approval-datetime: 2026-12-24T02:59:41+0100
depends-on: [TRDD-HNBZOTR4]
blocked-by: []
---

# four more mod tests fail by the clock of a loaded machine and stop a release

## Problem

The fourth full publish attempt of 0.3.0 was refused inside the push on 2026-12-24, at a load average of about 210: 4 of 675 mod tests failed. Nothing reached GitHub. The same tests had passed twice in the same attempt. None of the four says anything about the mods:

- Two tests of the install lock: the helper untilDone gave up after 4 s of real time. That inner watch was set for the 5 s of the test kit, and TRDD-EG2D8LRO raised the outer one to 60 s and missed it.
- The speed test of the command reader: the fastest of six rounds took 6943 ms, over 5000 ms. The mod test runtime has no processor clock, and it runs this code about 40 times slower than Node.
- The test of the growth measurement itself: 149 s, over its watch of 140 s, because it timed a real quadratic loop.

Worse, and not a failure yet: redact-linear-a and redact-linear-b took 588 and 527 s, and the kit stops a file after 600 s.

## Decision

No limit is raised to get a pass. Each test judges what it is for, without the clock of the machine.

1. The inner watch follows the outer one, from one constant beside it.
2. The test of the measurement gets a clock that counts the work of each scan. Its verdict is then exact, and more cases fit in: n to the power 1.6, n log n, and a linear scan that is slow.
3. How long the command reader takes is judged in the Node tests, in processor time: under 150 ms for the four long texts, which take about 28 ms, and less than 8 times as long for four times the text. The mod test still reads the same texts.
4. The linear-time tests are in four files instead of two. No shape, limit or number of rounds changed.
- 2026-12-25: this TRDD is closed together with TRDD-HNBZOTR4. Its tests were pushed with 0.3.0, but the speed test of point 3 then failed on two macOS runners of GitHub (8.2 and 9.5 over a limit of 8). The version that takes its place compares 16 times the text with a limit of 64 and is not released yet. It counts when a planted fault of about the own work of the reader fails it for each of its four texts, and when GitHub is green.
- 2026-12-25: tests/atomic-write-async-contract.test.mjs got 60 s instead of 10. That is no exception to the rule above that no limit is raised to get a pass: this limit does not judge speed, it only gives a name to a loop without end, and a test that does almost no work took 31 s on the loaded machine.

## Acceptance

- [x] the four tests pass at a load average above 150, and a planted fault in what each one checks still fails it
- [x] no test file takes more than half of the 600 s after which the kit stops it, at a load average above 150
- [x] 0.3.0 is pushed with them

## Evidence

- 2026-12-24, b0df8734: 675 of 675 mod tests in 287 s at a load average of 160, before the files were balanced; the longest two then took 285 and 279 s, and shapes were moved between them after that run. Planted faults, each on a scratch copy: a reader that goes over the whole text at each command reads 12.2 against the limit of 8; eight times the work takes 189 ms; a growth limit of 20 fails the test of the measurement; a session that never stops waiting for the lock fails both lock tests after 50 s.
- 2026-12-25: 676 of 676 mod tests at a load average of 395 to 456; the slowest file, redact-linear-c, took 225 s of the 600 s, the next ones 191, 188 and 187 s. The speed test with 16 times the text, with planted work that grows with the square of the text and is half of the own work of the reader at the small size: 84, 268, 244 and 237 for the four texts, over the limit of 64; without it 6, 3, 19 and 24.
- 2026-12-25: 0.4.0 is released with the speed test that compares 16 times the text, and CI of the released commit is green on Linux and macOS.

## Approval log

- 2026-12-24T02:59:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T10:02:33+0100 — column → dev. stops the release.
- 2026-12-24T10:02:44+0100 — column → testing. the release run is its test.
- 2026-12-25T01:18:12+0100 — column → blocked. depends-on was set; blocked-by is now [TRDD-HNBZOTR4].
- 2026-12-25T12:47:57+0100 — column → testing. TRDD-HNBZOTR4 changed; blocked-by is now [].
- 2026-12-25T12:48:48+0100 — column → ai_review. released with 0.4.0.
- 2026-12-25T12:48:52+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; released with 0.4.0 on 2026-12-25.
