---
trdd-id: LESB9C8R
title: a derived TRDD can be finished while its derived-kind contradicts the list that holds it
column: testing
status: tasked
created: 2026-12-23T19:29:12+0100
updated: 2026-12-23T23:23:05+0100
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
approval-datetime: 2026-12-23T19:29:12+0100
---

# a derived TRDD can be finished while its derived-kind contradicts the list that holds it

## Problem

Run on 2026-12-23. An open child with `derived-kind: eht` is moved from `eht` to `npt` of its parent. Lint reports GRAPH-KIND-MISMATCH, and `set <child> derived-kind npt` clears it. When nobody does that and the child is moved to complete, its header is frozen and the finding stays for good. `set` on the parent cannot see that later move.

## Ways

- `set` on the parent changes `derived-kind` of the open child together with the list, as `new --derived` writes both.
- `move` of the child to a finished column refuses while the two contradict, and names the command.

## Acceptance

- [x] no sequence of set and move leaves this finding on a finished or archived TRDD
- [x] tests/derived-lists.test.mjs also says for every refused set which fault it would have added, so that a rule that is too strict is seen; and it says what it does not try: several children, a finished parent, children in proposals or in LOCAL scope
- [x] it runs fast enough for a suite that a release runs twice (the first run took 87 and 58 seconds for two tests on a loaded machine)

## Decision

- The gate of issue 48 in `move` and `archive` now also refuses a derived-kind that names the other list, judged by lint's own check, and names the command that puts it right. Not chosen: `set` on the parent writing into the child, because a derived-kind set by hand on the child would still get past it.
- Found with it: `archive` of an unfinished TRDD as it is skipped the gate of issue 48, so a missing `derived: true` was frozen for good. Every archiving is judged now.

## Evidence

- 2026-12-23: tests/derived-lists.test.mjs, 5 tests, 37 s at a load average of 190 (before: 145 s for two of them). Every refused set is explained by the fault it would have added. Four changes of the rule were tried, two of the gate, one too loose and one too strict: each makes a test fail.

## Approval log

- 2026-12-23T19:29:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
