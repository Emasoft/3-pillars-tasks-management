---
trdd-id: 4V38JD1B
title: a PRRD rule whose created stamp is later than now refuses every clock stamp of updated
column: backburner
status: tasked
created: 2026-11-19T15:14:56+0100
updated: 2026-11-19T15:14:56+0100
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
approval-datetime: 2026-11-19T15:14:56+0100
---

# a PRRD rule whose created stamp is later than now refuses every clock stamp of updated

## Issue
Found on 2026-11-19 while fixing TRDD-7XT3GB1Y. That fix makes lint and every writer refuse a metadata block whose updated is earlier than its created. Two writers stamp updated with the clock: set on another key (src/lib/pillar/cli.ts near line 896) and the version-raise stamp of edit (updatedStampEdits, near line 1257). When a block's created is later than now (written by hand, or named with add --meta created:<future>), the clock stamp is earlier than created, so the gate refuses the version raise and the set. Found by reading the code; not run.
## Task
Decide how a stamp later than the time of the write is handled (refused at write, flagged by lint, or tolerated), and make the clock stamps work on such a block or name the repair. This touches the open USER question D1 of TRDD-4JWNJQEE; a check against the current time makes lint answer differently on the same bytes over time, so the choice goes to the USER.
## Acceptance
- [ ] A test shows the refusal on a block with a future created (version raise and set on another key) before the fix.
- [ ] The decision and its reason are recorded here.
- [ ] After the fix, the same test lands or is refused with a message naming the repair.

## Approval log

- 2026-11-19T15:14:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
