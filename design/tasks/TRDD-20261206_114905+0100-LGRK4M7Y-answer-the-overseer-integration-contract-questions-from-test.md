---
trdd-id: LGRK4M7Y
title: Answer the Overseer integration contract questions from tests
column: todo
status: tasked
created: 2026-12-06T11:49:05+0100
updated: 2026-12-06T12:27:12+0100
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
approval-datetime: 2026-12-06T11:49:05+0100
---

# Answer the Overseer integration contract questions from tests

USER, 2026-12-06, verbatim: "yes, of course, you are the solve responsible for the implementation of the 3-pillars rules and its tools. you must guide the overseer claude in understand and use those correctly when orchestrating the fleet of agents." The Overseer session (MANAGER plugin) asked seven questions: entry points to load; the machine interface (verbs, porcelain order, exit codes); addressing many projects and scope roots; identity and authority flags outside the harness; the sanctioned whole-board read; version detection and pinning; what both plugins need to stay consistent. Done when: each of the seven has a written answer tested on a named binary path, sent to the Overseer session and saved under docs.

## Approval log

- 2026-12-06T11:49:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-06T12:00:01+0100 — column → todo by main-agent@3-pillars-tasks-management. USER order 2026-12-06: this session must guide the Overseer session; queued for work

## Done when

- [ ] each of the seven questions has a written answer tested on a named binary path
- [ ] the answers are sent to the Overseer session and saved under docs

## Design

- Method: every answer comes from a run on a scratch copy of a corpus and names the binary path and its mode. The first measurements of 2026-12-06 (plugin copy 0.2.4 in corpus-walk mode, and the launcher copy) cover the machine interface, the whole-board read and version detection. Entry points, many-project addressing, authority flags and the shared consistency checks are still to be tested.
