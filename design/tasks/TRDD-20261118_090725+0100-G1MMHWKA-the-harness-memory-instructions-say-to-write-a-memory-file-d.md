---
trdd-id: G1MMHWKA
title: The harness memory instructions say to write a memory file directly and the memory wiki hook refuses that write
column: backburner
status: tasked
created: 2026-11-18T09:07:25+0100
updated: 2026-11-18T09:07:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T09:07:25+0100
---

# The harness memory instructions say to write a memory file directly and the memory wiki hook refuses that write

## Issue

On 2026-11-18 the main session followed the memory section of its system prompt (write the memory as a file with the Write tool, then add a line to MEMORY.md), and the write was refused by a hook of the memory wiki, which accepts a page only through `memgrep` verbs. Both instruction sets are loaded in every session of this machine and say opposite things about the same folder. The page was then written through `memgrep` by a worker.

## Task

Name which instruction wins for a memory page and for MEMORY.md, and where that is written so that a session reads it before its first memory write. Both instruction sets belong to other projects (the harness and the janitor plugin). This card holds the evidence; a report to their owners is the USER's call.

## Acceptance

- [ ] The winning instruction is named in a place a session reads, or the card says what was checked and who owns the conflict.

## Approval log

- 2026-11-18T09:07:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
