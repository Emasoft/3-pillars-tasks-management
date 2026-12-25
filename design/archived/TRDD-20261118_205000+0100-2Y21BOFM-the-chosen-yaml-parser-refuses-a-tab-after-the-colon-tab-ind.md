---
trdd-id: 2Y21BOFM
title: the chosen YAML parser refuses a tab after the colon tab indentation and a comment glued to a quoted scalar
column: superseded
status: archived
created: 2026-11-18T20:50:00+0100
updated: 2026-12-25T12:37:15+0100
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
approval-datetime: 2026-11-18T20:50:00+0100
superseded-by: [0L8OPJFX]
---

# the chosen YAML parser refuses a tab after the colon tab indentation and a comment glued to a quoted scalar

## Issue
Recorded on TRDD-DO90L9NE (stage 3, 2026-11-18) as its own TRDD: saphyr-parser 0.3.3, the K01 winner, refuses three shapes that trddgrep accepts: a tab after `:` (84 mutation files), tab indentation (60) and a comment glued to a double-quoted scalar `"x"#c` (15). No real card holds any of them (0 of 5677).
## Task
Decide, in the parse layer of the kanbangrep crate, whether to accept each shape as trddgrep does or to refuse it with a message, and test each.
## Acceptance
- [ ] Each of the three shapes has a test with the decided outcome, and the decision is on this card.

## Approval log

- 2026-11-18T20:50:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:37:15+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
