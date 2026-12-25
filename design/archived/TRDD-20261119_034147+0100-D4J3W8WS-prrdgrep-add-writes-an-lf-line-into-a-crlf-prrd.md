---
trdd-id: D4J3W8WS
title: prrdgrep add writes an LF line into a CRLF PRRD
column: complete
status: archived
created: 2026-11-19T03:41:47+0100
updated: 2026-12-25T19:12:25+0100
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
approval-datetime: 2026-11-19T03:41:47+0100
---

# prrdgrep add writes an LF line into a CRLF PRRD

Probed 2026-11-19 on the built dist/prrdgrep.mjs during TRDD-RY9I7EKB increment 1: add on a PRRD with CRLF line endings inserts the new rule line with an LF ending, so the file gets mixed line endings. init --upgrade already takes the ending of the closing fence (8af1f56); add should take the ending of the neighbouring line the same way.

## Evidence

- 2026-12-25: tried on a PRRD with CRLF line ends: after prrdgrep add silver all 25 lines end in CRLF.

## Acceptance

- [x] what this TRDD asks for is there

## Approval log

- 2026-11-19T03:41:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:12:25+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
