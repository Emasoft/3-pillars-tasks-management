---
trdd-id: NG8SIGQ6
title: a TRDD whose header lost its opening line is read as one without a header, and its author can be rewritten
column: backburner
status: tasked
created: 2026-12-23T23:49:39+0100
updated: 2026-12-23T23:49:39+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
key-phrases: [header-guard]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T23:49:39+0100
---

# a TRDD whose header lost its opening line is read as one without a header, and its author can be rewritten

## Problem

Found on 2026-12-23 while the review checked TRDD-WY9140OP. A merge or a hand edit can take away the `---` that opens the header, or leave another line in its place (four dashes, two, an indented one). Since TRDD-BIARK6KN the reader refuses a header without its closing line, with a stray one, or with something above it. Without the opening line it still sees a TRDD that has no header at all:

- the write guards have nothing to protect then, and `edit` accepts a new author. When a person puts the line back, that author counts.
- lint reports every field as missing and promises five repairs, and `fix` refuses them all.

The CLI cannot bring a healthy TRDD into this state: three tries were refused. Version 0.3.0 has this fault too.

## Task

The reader refuses such a TRDD like the other damages, names the line, and says how it is repaired.

## Acceptance

- [ ] nine shapes of a wrong or lost opening line are tried: lint names the damage, no write verb changes a field, and the message says what to do
- [ ] a TRDD that never had a header is still read as before, and fix still builds one for it
- [ ] on the real TRDDs of this machine the change names no healthy one as damaged
- [ ] the kanban page shows such a TRDD as damaged too
- [ ] README and lint say the same

## Approval log

- 2026-12-23T23:49:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
