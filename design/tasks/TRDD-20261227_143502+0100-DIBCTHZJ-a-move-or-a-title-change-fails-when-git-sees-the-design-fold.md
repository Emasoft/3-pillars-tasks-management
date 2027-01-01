---
trdd-id: DIBCTHZJ
title: a move or a title change fails when git sees the design folder through a link or as a repository of its own
column: testing
status: tasked
created: 2026-12-27T14:35:02+0100
updated: 2026-12-27T20:39:22+0100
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
approval-datetime: 2026-12-27T14:35:02+0100
---

# a move or a title change fails when git sees the design folder through a link or as a repository of its own

Found by the review of the release candidate after 0.5.0 on 2026-12-27; brought in by d9704ac1 and 313b3f1d, in no release. (1) design is a link to a subfolder of a repository: git refuses the paths spelled through the link, and every move and title change of a followed card is refused, where 0.5.0 renamed it. (2) design is a repository of its own: git mv runs in the folder of the card and the staging in the parent of design, so set title fails and leaves a rename in the index that is not on disk.

## Design

Every git call about a card runs in the real folder of that card, with real paths.

## Acceptance

- [x] move, archive and set title of a followed card work through a linked design folder and through a linked zone folder, and the change is staged; a zone linked into another repository or into none gets a plain rename; held by tests
- [x] the same with design as a repository of its own, held by tests
- [x] what git refuses for another reason is still refused with nothing changed, held by the tests that are there

## Approval log

- 2026-12-27T14:35:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:00:57+0100 — column → dev by main-agent@3-pillars-tasks-management. a fix found by the release review or issue 78, small enough to need no design round. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
- 2026-12-27T20:39:22+0100 — column → testing. built; the single test files pass, the full suites run on the release copy.
