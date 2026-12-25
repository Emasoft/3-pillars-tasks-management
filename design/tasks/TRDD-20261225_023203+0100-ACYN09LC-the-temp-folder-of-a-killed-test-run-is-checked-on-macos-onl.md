---
trdd-id: ACYN09LC
title: the temp folder of a killed test run is checked on macOS only
column: backburner
status: tasked
created: 2026-12-25T02:32:03+0100
updated: 2026-12-25T03:39:11+0100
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
approval-datetime: 2026-12-25T02:32:03+0100
---

# the temp folder of a killed test run is checked on macOS only

## Problem

TRDD-MIONPPG9 was completed and archived by the main agent on 2026-12-25 with its second box ticked. That box asks for a test held on macOS and Linux, and nothing had run on Linux. An archived TRDD cannot be changed, so the missing part stands here.
Two more things that its evidence leaves open. Under the rule written there before the run, 19 processes outside the process group are undecided: they were ending and had no name any more (18 of Node, one shell). And its title promises more than the change does: it covers the Node checks that pytest starts, as the publisher and GitHub run them. The folder of a killed run stays until the next such run, and npm test or node --test started by hand still uses the plain temp folder.

## Acceptance

- [x] tests/test_own_temp.py passes on Linux, seen in a run on GitHub
- [ ] after the Node suite has run on Linux no folder 3p-t-* is left in the temp folder, or the reason is written here

## Evidence

- 2026-12-25, pull request 71, CI run 51704531654: the three tests of tests/test_own_temp.py pass on ubuntu-latest and on macos-latest, inside a complete run of the suite there. A folder that cannot be removed was named on stderr only, which pytest hides when all tests pass; it is a warning now, so the next run shows whether one is left.

## Approval log

- 2026-12-25T02:32:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
