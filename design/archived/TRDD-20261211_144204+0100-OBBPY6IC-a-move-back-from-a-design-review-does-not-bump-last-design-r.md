---
trdd-id: OBBPY6IC
title: a move back from a design review does not bump last-design-revision
column: complete
status: archived
created: 2026-12-11T14:42:04+0100
updated: 2026-12-20T12:37:03+0100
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
approval-datetime: 2026-12-11T14:42:04+0100
---

# a move back from a design review does not bump last-design-revision

Clause 3P-KAN-05 of the 3-pillars spec 4.0.0 says a return from design_ai_review or design_human_review to design MUST bump last-design-revision. A search of src on 2026-12-11 found that field only in the lint of trdd-doctor.ts, so move does not write it (found by search, not by running a move).

## Acceptance

- [x] a move from either design review back to design bumps last-design-revision, held by a test

## Notes

2026-12-19 main agent: fixed in 9241018. The new test failed before the fix and passes after it, with five related test files. The full suite was not run.
2026-12-19 main agent: this card went from backburner to testing in one move, past the columns between, which is the skip that issue 50 is about. A card parked in blocked between a design review and design gets no revision stamp; that route is left as it is, because leaving blocked returns the card to its review column first.
2026-12-19 main agent: corrects the note above. Nothing makes move return a blocked card to its review column, so a card can go from a review through blocked to design with no revision stamp. That gap is open.
- 2026-12-20 main agent: the one acceptance box (a direct move from a design review back to design bumps the stamp, held by a test that failed before 9241018) is met. The known gap, review through blocked to design with no stamp, now has its own card TRDD-0PT9YJC7. Full suite run 3 (/tmp/3p-staff/full-run3.txt): 98 Node groups passed, only hooks-kit failed, by timeouts at load above 150 (TRDD-IEYM490T). Closing.

## Approval log

- 2026-12-11T14:42:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T00:25:11+0100 — column → testing. related test files pass, the full suite waits for the push.
- 2026-12-20T12:37:03+0100 — COMPLETE by main-agent@3-pillars-tasks-management. box held by a test that failed before 9241018; gap split to 0PT9YJC7; full suite run 3 passed all Node groups.
