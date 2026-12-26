---
trdd-id: BIZ604LV
title: the design guard misses a write that follows shell arithmetic
column: backburner
status: tasked
created: 2026-12-26T11:06:55+0100
updated: 2026-12-26T11:06:55+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T11:06:55+0100
---

# the design guard misses a write that follows shell arithmetic

The reader of shell commands in hooks/design-guard/logic.ts takes an operator inside an arithmetic expansion for the start of a here-document. The rest of the command then counts as text, and a write into a design folder after it is not seen. Found by the mods expert with a probe on 2026-12-26 and read in the code by the main agent. The exact spelling is in the report of the agent and not here. The guard keeps honest subagents from slips; it is no sandbox.

## Acceptance

- [ ] a write into a design folder after an arithmetic expansion is refused, in every place the reader skips over a bracket, held by table rows that failed before
- [ ] a here-document inside a command substitution is still read as text, and no command that is refused today passes

## Approval log

- 2026-12-26T11:06:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
