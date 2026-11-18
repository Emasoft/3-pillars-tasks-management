---
trdd-id: CEZSHEZI
title: trddgrep writes an aimaestro-trdd.sh verify hint into card approval lines
column: todo
status: tasked
created: 2026-11-18T20:49:52+0100
updated: 2026-11-18T20:49:52+0100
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
approval-datetime: 2026-11-18T20:49:52+0100
---

# trddgrep writes an aimaestro-trdd.sh verify hint into card approval lines

## Issue
Audit row I11. `dist/trddgrep.mjs` 6165 and 6293 write an approval-log or verdict line that tells readers to run `aimaestro-trdd.sh verify <id>`, an ai-maestro script not shipped here, when a caller passes an approval or verdict token. The audit classified it by its text, not by whether a caller can reach it without ai-maestro.
## Task
Find the source of the two lines, decide whether the token branches have any caller left in this plugin, and drop them or reword the hint.
## Acceptance
- [ ] No bundle writes the name of an ai-maestro script into a card.

## Approval log

- 2026-11-18T20:49:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
