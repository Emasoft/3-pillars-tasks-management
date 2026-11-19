---
trdd-id: J6NRZ9NE
title: check that prrdgrep keeps a rule's created stamp fixed and moves updated with its version
column: todo
status: tasked
created: 2026-11-19T13:04:55+0100
updated: 2026-11-19T13:17:58+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T13:04:55+0100
---

# check that prrdgrep keeps a rule's created stamp fixed and moves updated with its version

## Task
The mods-expert-developer repo card QWOQBLCF asked that prrdgrep lint check the stamp line of every PRRD rule: its date format, that the creation stamp never moves, and that the change stamp moves exactly when the rule's version moves. In this repo the stamps are the `created` and `updated` keys of the metadata block (TRDD-4JWNJQEE). By a worker's reading, not yet checked here: lint checks that each date key is an ISO date on the calendar (src/lib/pillar/prrd-meta.ts lines 111-114), and `set` keeps `created` write-once (lines 162-163). Whether `add`, `edit` and `init --upgrade` keep `created` fixed, and whether `updated` moves whenever a rule's version moves, was not checked. Carried from QWOQBLCF before that card closes.
## Acceptance
- [ ] Each prrdgrep write path (add, edit, set, init --upgrade) is run against a scratch PRRD: `created` never changes once written, and `updated` changes whenever the rule's version changes. Each result is recorded on this card with the command and its output.
- [ ] Every write path that breaks either property gets its own bugfix card.
- [ ] QWOQBLCF also asked for a lint check of these two properties and for a line in rules/prrd-design-rules.md. lint reads one file and no history, so decide what it can check from one file (for example, that `updated` is not earlier than `created`); then add one line to rules/prrd-design-rules.md that says which stamp properties are enforced, and by which verb.

## Approval log

- 2026-11-19T13:04:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
