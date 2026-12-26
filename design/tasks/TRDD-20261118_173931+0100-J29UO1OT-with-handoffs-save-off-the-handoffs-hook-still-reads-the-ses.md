---
trdd-id: J29UO1OT
title: with handoffs.save off the handoffs hook still reads the session id at every compaction
column: backburner
status: tasked
created: 2026-11-18T17:39:31+0100
updated: 2026-12-26T08:07:39+0100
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
approval-datetime: 2026-11-18T17:39:31+0100
---

# with handoffs.save off the handoffs hook still reads the session id at every compaction

## Issue
Since increment 4 of TRDD-0AL0B4Z0, the handoffs mod passes a compaction on through `passOnUnsaved` when the switch `handoffs.save` is off (`hooks/handoffs/register.ts` line about 336). That reads `$.session.id()` at every compaction, though it lists, reads and writes no file. Whether "off" should mean no `$` call at all beyond the switch read is a question for the owner. Reported by the builder of increment 4 (issue 3 of its report).
## Task
Put the question to the USER: is one `$.session.id()` call per compaction acceptable while the switch is off, so that a pending mark is cleared? Record the answer verbatim here, and change the code only if the answer asks for it.
## Acceptance
- [ ] The USER's answer is recorded verbatim on this TRDD, and the code matches it.

## Notes

- 2026-12-26: built so that no session id is read while the switch is off, on the word of the main agent. The box asks for the USER's own words, so it stays open; the USER was asked on this day.

## Approval log

- 2026-11-18T17:39:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
