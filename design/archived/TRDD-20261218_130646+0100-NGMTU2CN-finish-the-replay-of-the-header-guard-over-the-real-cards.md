---
trdd-id: NGMTU2CN
title: Finish the replay of the header guard over the real cards
column: complete
status: archived
created: 2026-12-18T13:06:46+0100
updated: 2026-12-23T20:33:14+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: audit
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T13:06:46+0100
---

# Finish the replay of the header guard over the real cards

Code review of BIARK6KN 2026-12-18, report in reports_dev/code-reviewer. The replay is partial. move stopped at about 136 of 464 task cards, edit tried only the title line of 150 cards, fix dry run produced no repair so it proves nothing, set was not replayed. 0 guard refusals in what ran.

## Notes

- 2026-12-23: replayed for real on temporary copies of all cards of the projects on this machine, with the library functions behind the verbs: 2517 open cards, 14242 writes done by set (two fields), append, check-box, move (dev, then testing), promote, refuse, archive and fix. The header guard refused none and nothing threw; every other refusal came from a known rule (a finished card, an open prerequisite, no box to tick, a home folder path). edit was replayed in memory with 11242 edits (TRDD-BIARK6KN).

## Acceptance

- [x] every write verb is replayed over the real cards, and each refusal of the header guard is explained

## Approval log

- 2026-12-18T13:06:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:33:14+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
