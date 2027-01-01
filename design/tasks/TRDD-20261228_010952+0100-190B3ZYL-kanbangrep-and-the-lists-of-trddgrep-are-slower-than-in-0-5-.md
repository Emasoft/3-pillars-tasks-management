---
trdd-id: 190B3ZYL
title: kanbangrep and the lists of trddgrep are slower than in 0.5.0 on a large corpus
column: testing
status: tasked
created: 2026-12-28T01:09:52+0100
updated: 2027-01-01T17:39:12+0100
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
approval-datetime: 2026-12-28T01:09:52+0100
---

# kanbangrep and the lists of trddgrep are slower than in 0.5.0 on a large corpus

Found on 2026-12-28 by the simulations of TRDD-PA2DC9T1, before the release. With 5,000 TRDDs kanbangrep of the release candidate needed 3.1 s of processor time where 0.5.0 needed 1.9 s, and the board, next and roots of trddgrep needed 20% more than before.

kanbangrep asked for the scope of the path of each single card, and that question has cost more since the folder of an agent group is known by itself and not by its name (TRDD-QZ340NAW). trddgrep listed each folder twice more to name files that no command reads and ids that two files carry.

## Design

The scope is asked once for each folder of cards. A single card differs from its folder only by a name that makes it LOCAL or by being a link that leads elsewhere, and only then is it asked by itself. The faults of names come from one look at the folders.

Processor time at 5,000 TRDDs, the best of five runs in turns, 0.5.0 and then now: kanbangrep 1.52 and 0.75 s, the board 0.32 and 0.36 s, roots 0.32 and 0.37 s, next 0.31 and 0.35 s, a search 0.71 and 0.70 s, lint 1.29 and 1.39 s. What is left over is the check of the links in a design folder and that of the names.

## Acceptance

- [x] no command needs more than 20% above 0.5.0 at 5,000 TRDDs, the value set before the first measurement
- [x] a card is still of LOCAL scope by its name, in a linked zone and as a link, held by a test that also passes before the change
- [ ] it is in a release

## Notes

2026-12-28: the second round of the simulations timed all 415 commands again. One was over the limit: a move between two zones, 0.23 and 0.29 s, because it asks git twice more whether both folders lie in one repository. Two real folders side by side, neither a repository of its own, do, and git is not asked for them any more: 0.27 s, 14 to 16% above 0.5.0.

## Approval log

- 2026-12-28T01:09:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-28T01:10:30+0100 — column → testing. found, fixed and measured the same night; the release is what is left. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
