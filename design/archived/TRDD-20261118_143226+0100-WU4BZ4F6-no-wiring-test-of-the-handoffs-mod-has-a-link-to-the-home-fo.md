---
trdd-id: WU4BZ4F6
title: No wiring test of the handoffs mod has a link to the home folder or a refused stat
column: complete
status: archived
created: 2026-11-18T14:32:26+0100
updated: 2026-11-18T17:43:22+0100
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
approval-datetime: 2026-11-18T14:32:26+0100
implementation-commits: [062b68a]
---

# No wiring test of the handoffs mod has a link to the home folder or a refused stat

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issue 7 and its mutant M8). `realPathOf` is now one function for the drafts mod and the handoffs mod (`hooks/real-path.ts`). A mutant in which it returns the spelling it was given, with no link followed, passes all of `hooks/tests/handoffs.test.ts` (34 pass by the builder's run); only `hooks/tests/requirements-drafts.test.ts` fails on it (3 tests). So the handoffs mod has no test of its own for the case the resolver exists for: a project path that is a link to the home folder, and a stat that is refused.

## Task

Add to `hooks/tests/handoffs.test.ts` a test in which the session root is a link to the home folder (no handoff may land in the home folder) and one in which the stat is refused (the save fails loudly), as the drafts mod has them.

## Acceptance

- [x] The mutant "realPathOf returns the spelling" fails `hooks/tests/handoffs.test.ts`.

## Approval log

- 2026-11-18T14:32:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T17:43:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the four tests are in 062b68a, the mutant fails them by the builder's run, and the main session saw them pass.

## Result (2026-11-18)

Added in 062b68a (increment 4 of TRDD-0AL0B4Z0): the `fs.stat` stub of `hooks/tests/handoffs.test.ts` now answers links (`realPaths`), refusals (`statDeny`) and paths with no real path (`unresolved`), and the describe "handoffs: real paths" has four tests: a session root that links to home, a repository root that links to home, a refused stat, and a path with no real path. The builder's mutant "realPathOf returns the spelling" fails all four (reported by the builder; the main session read the mutant table and the tests, and did not run the mutant). Checked by the main session: the test diff read whole and the file passes, 46 tests, on 062b68a's tree.
