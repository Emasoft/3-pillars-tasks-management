---
trdd-id: W5654UBF
title: Two fastedit defects met while editing with line ranges
column: backburner
status: tasked
created: 2026-11-18T08:49:46+0100
updated: 2026-11-18T09:39:42+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:46+0100
---

# Two fastedit defects met while editing with line ranges

## Issue

By the report of the builder of commit 7e14520 (2026-11-18): a `fastedit edit --lines` snippet whose first line is blank put a blank line between its lines; and a trailing blank line of a snippet was dropped. Both were repaired by hand in the same step and the spliced blocks were compared byte for byte. Neither was reproduced by the main session.
Second report of the second defect, 2026-11-18: the worker that wrote the rule files of TRDD-2EE3BIQY inserted a new section into `rules/references/trdd-design-tasks-full.md`; by its report the trailing empty line of the snippet was dropped, `fastedit diff` showed it and a second edit restored it. TRDD-2VQ0KVFU was minted for this by mistake, before this card was read, and is cancelled as a duplicate of this card.

## Task

Reproduce both on a scratch file with the installed fastedit version, and record the exact commands.

## Notes

fastedit belongs to another project. A report to its owner is outward-facing and is the USER's call.

## Acceptance

- [ ] Both are reproduced with their commands, or shown not to reproduce; the USER has decided on a report.

## Approval log

- 2026-11-18T08:49:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
