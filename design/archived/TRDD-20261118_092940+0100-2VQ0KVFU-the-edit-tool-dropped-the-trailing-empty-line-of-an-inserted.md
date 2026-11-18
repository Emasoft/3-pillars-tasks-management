---
trdd-id: 2VQ0KVFU
title: The edit tool dropped the trailing empty line of an inserted section
column: cancelled
status: archived
created: 2026-11-18T09:29:40+0100
updated: 2026-11-18T09:40:31+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T09:29:40+0100
---

# The edit tool dropped the trailing empty line of an inserted section

## Issue

On 2026-11-18 a worker inserted a new section into `rules/references/trdd-design-tasks-full.md` with `fastedit`. By its report the tool stripped the trailing newline of the snippet, so the empty line between the new section and the next heading was missing; `fastedit diff` showed it and a second edit restored it. The main session did not reproduce it; the exact command is in the worker's transcript, not on this card. Whether it is one of the two defects of TRDD-W5654UBF was not checked (that card is about edits with line ranges).

## Task

Reproduce it on a scratch file (insert a snippet that ends with an empty line before a heading), and write down for briefs the form that keeps the empty line. `fastedit` belongs to another project; a report to its owner is the USER's call.

## Acceptance

- [ ] Reproduced or not, with the command; the brief template of the main session says how to keep the empty line.

## Approval log

- 2026-11-18T09:29:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T09:40:31+0100 — CANCELLED by main-agent@3-pillars-tasks-management. Duplicate of TRDD-W5654UBF, whose second defect is the same one ("a trailing blank line of a snippet was dropped"). Minted on 2026-11-18 before that card was read; its evidence is appended there..
