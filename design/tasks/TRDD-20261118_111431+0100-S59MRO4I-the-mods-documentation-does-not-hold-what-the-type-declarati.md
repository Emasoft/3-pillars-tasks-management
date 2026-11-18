---
trdd-id: S59MRO4I
title: The mods documentation does not hold what the type declarations say about a compaction
column: backburner
status: tasked
created: 2026-11-18T11:14:31+0100
updated: 2026-11-18T11:14:31+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:14:31+0100
---

# The mods documentation does not hold what the type declarations say about a compaction

## Issue

Met by the builder of TRDD-0AL0B4Z0 on 2026-11-18, by its report, not read by the main session. The chapters belong to the mods-expert-developer plugin (another repository, where this session makes no write). (1) The reference chapter lists only `{ skip: reason }` as an answer of a `session.compact` hook; the type declarations of 2.1.317 also allow changing the instructions and the messages and answering with own messages. (2) The chapters on events and on the API, two of the three the task named for compaction, hold nothing on a compaction or on `/clear`. (3) That `$.fs.write` creates the missing folders is in no chapter, only in the type declarations.

## Task

1. Read the three points in the installed chapters and in the types of the installed build.
2. Hand them to the owner of that plugin. Filing an issue on its repository is outward-facing and needs the USER's word; until then this TRDD is the record.

## Acceptance

- [ ] Each point is confirmed or withdrawn from a read by the main session.
- [ ] The USER has decided how the points reach the mods-expert-developer plugin.

## Approval log

- 2026-11-18T11:14:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
