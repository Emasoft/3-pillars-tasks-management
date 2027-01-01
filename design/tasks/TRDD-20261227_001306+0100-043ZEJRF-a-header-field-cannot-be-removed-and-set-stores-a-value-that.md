---
trdd-id: 043ZEJRF
title: a header field cannot be removed and set stores a value that looks like an option
column: testing
status: tasked
created: 2026-12-27T00:13:06+0100
updated: 2026-12-27T13:41:51+0100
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
approval-datetime: 2026-12-27T00:13:06+0100
---

# a header field cannot be removed and set stores a value that looks like an option

Issue 76 of the repository (from the janitor project, 0.5.0). set <id> review-after "" leaves an empty key, set <id> review-after --unset stores the word, and a card replaced by an issue of another repository is refused in superseded-by without a way to go.

## Design

- Removal is an option of set, not a new verb: a new verb would take a word away from the search (order of the USER: the grep-like syntax remains). set <id> <field> --unset removes the line under the guards of set; a field that every card must have is refused.
- set refuses a value that begins with two hyphens and names the marker -- that lets it through.
- The refusal of superseded-by names the way: cancelled with a reason.

## Acceptance

- [x] a field is removed, a required or guarded one is refused, held by tests
- [x] a value that looks like an option is refused, and passes behind the marker, held by a test
- [x] the refusal of superseded-by names cancelled with a reason, held by a test
- [ ] issue 76 is answered after the release

## Notes

2026-12-27, correction of the last line of the Approval log: this TRDD was built in 313b3f1d alone; d9704ac1 belongs to TRDD-3QXDD87D. What passed on the release candidate built from 99da066c: all 129 Node test files, the lint and the type check. Owed: the tests of the mods, which failed on a full disk, and the Python tests: 13 of their 14 failures and the error were in one file, which passed whole when it ran again alone; the last one, the Node suite started from pytest, has no known cause yet.

## Approval log

- 2026-12-27T00:13:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T13:19:22+0100 — column → testing by main-agent@3-pillars-tasks-management. built in d9704ac1 and 313b3f1d; waits for the release and the answer on its issue. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
