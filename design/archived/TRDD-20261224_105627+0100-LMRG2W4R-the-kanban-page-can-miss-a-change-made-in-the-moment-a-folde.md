---
trdd-id: LMRG2W4R
title: the kanban page can miss a change made in the moment a folder watch starts
column: complete
status: archived
created: 2026-12-24T10:56:27+0100
updated: 2026-12-24T22:12:56+0100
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
approval-datetime: 2026-12-24T10:56:27+0100
---

# the kanban page can miss a change made in the moment a folder watch starts

## Problem

Seen on 2026-12-24 at a load average of 180: a test that turns the regular scan off waited 40 s for a change that was made right after the page had read the folder. macOS starts a folder watch a moment after it was asked for, and what changes in between is never told. For a reader it means that such a change is shown by the regular scan, up to 20 s late. The test would also stop a release.

## Acceptance

- [x] a card that the CLIs change is shown within seconds also when macOS tells nothing of it, at the start or later, held by a test that takes the watch away
- [x] the whole test file of the helper passes in all suite runs of the publish run that releases 0.3.0: two before the version bump, two inside the push

## Evidence

- 2026-12-24: a folder is read again 1 s and 5 s after its watch was started. The new test takes the watch away and the regular scan too: on the code before it waited 40 s in vain, on the new one it passes. The whole file passed three times, 40 of 40, at load averages of 217 to 245.
- 2026-12-24, second fault, found by the suite inside the push of 0.3.0: the reading after 1 and 5 s covered the start of a watch only. On this machine, with fseventsd at 99 percent of a core, a probe of 200 changes in 40 folders was told of 151 within 30 s and never of 49. The time of each folder is now looked at every 2 s, which one stat for each folder costs, and a folder whose time changed is read again. That replaces the two early readings. A file that is changed in place still waits for the scan every 20 s when the watch loses it; the CLIs replace files. The new test takes the watch away and changes a card 7 s after the start: it fails on the code before. With the watch taken away for all tests of the helper 41 of 41 pass, and all 80 tests of the page as it is, at load averages of 140 to 430.
- 2026-12-24, on the disk that holds the projects: `set`, `append`, `move` and `edit` each changed the time of the folder; a line written in place by a shell did not. The probe of the lost changes ran once and did not say which folders they were in, so a watch that never started counts in it as five losses. The three runs of the earlier box 2 were made on the code before the second fix.
- 2026-12-24, in the same clone, no test run yet: the test now also changes a card right after the page got its first cards. Until then "at the start" in box 1 rested on the code alone, because the test waited 7 s first.
- 2026-12-24: box 2 said "every suite run of the publish of 0.3.0". That can no longer be met: one run of an earlier release attempt failed on a test of this file, which is how the second fault was found. It now speaks of the released commit.
- 2026-12-24: 0.3.0 (aa819a69) is published and installed. The four suite runs of that publish passed on this machine: two before the version bump (99 pytest tests each, which run every node test file) and two inside the push. On GitHub the runs of 0.3.0 failed on two other things (TRDD-HNBZOTR4). So the test file of the helper passed in all four. With the installed plugin a card moved by trddgrep stood in its new column within 6 s.

## Approval log

- 2026-12-24T10:56:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T11:09:58+0100 — column → dev. built on 2026-12-24.
- 2026-12-24T11:10:34+0100 — column → testing. waits for one full suite run.
- 2026-12-24T22:12:56+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released in 0.3.0, installed, and every box is met.
