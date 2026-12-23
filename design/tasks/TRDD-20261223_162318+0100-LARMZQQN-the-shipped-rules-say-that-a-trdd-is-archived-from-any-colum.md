---
trdd-id: LARMZQQN
title: the shipped rules say that a TRDD is archived from any column, as the USER ruled
column: backburner
status: tasked
created: 2026-12-23T16:23:18+0100
updated: 2026-12-23T20:08:31+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T16:23:18+0100
---

# the shipped rules say that a TRDD is archived from any column, as the USER ruled

## Task

The shipped rule texts say that only a finished TRDD is archived. The USER ruled otherwise on 2026-09-24. The whole passages, copied from TRDD-MQE5D28T of the project ai-maestro:

- USER 2026-09-24 (verbatim): "also there should be a special option to archive a trdd card in the trddgrep tool, so that it is not possible to be ambiguous. if the MANAGER decides to archive a card, no matter the column it is in, it must simply execute `trddgrep archive <TRDD-ID>` or `trddgrep archive <TRDD FILE PATH>` in the root of the project it belongs and it will be archived."
- USER 2026-09-24 (verbatim): "an archived trdd is automatically cancelled, but if the state column is failed, it must be preserved to show that when it was archived it was failed. An archived card can be in any column state. The archived cards are like corpses: you cannot change them anymore, since they become history that can be used by forensic to reconstruct the iter of an issue or the action of a malicious agent. The archived card is photographed forever in the state it was when it was archived. you can search with trddgrep among all archived cards, but no option in the trddgredp must exist to un-archive a trdd. its definitive. there is the 3 stage life metadata field in the frontmatter too that reports the 3 possible stages: proposed, tasked, archived. (but i don't remember the exact naming at the moment. maybe status? or life-stage?. Anyway, it can be a field that only has those 3 possible states."

Two things are to be kept apart. **From which column:** from any one; both passages say so. **Which column the archived TRDD keeps:** the second passage says that it is automatically cancelled unless it had failed, and also that it can be in any column state and is photographed in the state it had. The agent of that TRDD decided to keep every column (its decision D2, "A reading where only failed is kept is possible"), under the delegation of the USER quoted there. The tool of this plugin does the same.

**The specification says something else.** `3-pillars-spec.md` 4.0.0 of ai-maestro, its zone clauses 3P-ZON-01 to 07 and 10 to 12 read on 2026-12-23: 3P-ZON-05 lets only complete, completed, cancelled, superseded, published and live into `archived/`; 3P-ZON-06 adds `failed` after an express decision; 3P-ZON-02 and the last paragraph of 3P-ZON-12 say that an archived TRDD stands in one of these columns. No clause covers `todo`, `dev`, `testing` or `blocked`. So the tool follows the first ruling and goes further than the specification.

The passages, from a search for "archiv" over `rules/`, `skills/` and `README.md` on 2026-12-23. To correct: `rules/trdd-design-tasks.md` rule 12 (the list of columns, line 117); in `rules/references/trdd-design-tasks-full.md` the table row of `design/archived/` (811), the paragraph on `failed` that ends with "There is no archive as failed" (839 to 843) and the section on the set of columns (1169 to 1173). No change: `rules/universal-kanban.md` lines 45 and 74 agree with the rulings, and lines 900 to 907 speak about a finished TRDD that has not shipped yet. This correction says only what is ruled: any TRDD may be archived, a finished one as a matter of routine, any other one by a decision to give up, with `trddgrep archive <id>`; archived is definitive. Which column it keeps is left out until the USER has said it.

What the tool does, run on 2026-12-23, one call at a time: a TRDD in `todo`, `dev`, `testing`, `blocked` or `failed`, with an open acceptance box and no reason given, was archived with exit code 0. It keeps its column, and lint calls it clean.

## What is known

- A comment in the code quotes the same ruling: "photographed forever in the state it was when it was archived".
- The rule `trdd-design-tasks` lists the columns that may be archived: complete, completed, cancelled, superseded, published, live.
- None of the archived TRDDs of this project stands in an unfinished column: 248 complete, 11 cancelled, 7 superseded.
- `move <id> cancelled` also gives up on a TRDD, but it changes the column.
- A finished TRDD in design/tasks (column complete, one box open) can be moved to cancelled as well, with exit code 0 (run on 2026-12-23). Nothing in the passages speaks about that, and this TRDD leaves it as it is.

## Decision

- The tool stays as it is until the USER has said which column an archived TRDD keeps. The rule texts change for the part that is ruled.
- Should the USER want an archived TRDD to become cancelled unless it had failed, that is a change of the tool and gets its own TRDD.

## Acceptance

- [x] the two passages of the USER stand here complete, and the decision D2 is told apart from them
- [x] the passages named above say that any TRDD may be archived and how, and the test of the rule copies passes
- [ ] the USER has said which column an archived TRDD keeps: the one it had, or cancelled unless it had failed
- [ ] the clauses 3P-ZON-02, 3P-ZON-05, 3P-ZON-06 and 3P-ZON-12 are reported to the project ai-maestro as behind the ruling

## Notes

- 2026-12-23: the passages are corrected in rules/trdd-design-tasks.md and rules/references/trdd-design-tasks-full.md, for the part that is ruled; the tests of the rule texts pass (41 of 41). Which column an archived TRDD keeps stays open for the USER, and the report to ai-maestro is still to be made.

## Approval log

- 2026-12-23T16:23:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
