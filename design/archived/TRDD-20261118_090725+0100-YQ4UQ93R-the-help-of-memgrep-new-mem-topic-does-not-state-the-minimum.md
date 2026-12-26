---
trdd-id: YQ4UQ93R
title: The help of memgrep new-mem-topic does not state the minimum of fifteen phrases in a description
column: complete
status: archived
created: 2026-11-18T09:07:25+0100
updated: 2026-12-25T19:11:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T09:07:25+0100
---

# The help of memgrep new-mem-topic does not state the minimum of fifteen phrases in a description

## Issue

On 2026-11-18 the output of `memgrep new-mem-topic --help` (78 lines) was read in full before a page was scaffolded. Its text for `--description` names no minimum. The call was then refused with: "--description carries only 4 DISTINCT `/`-separated phrase(s); 15 is the minimum (MEMGREP_MIN_PAGE_PHRASES)". One worker run was lost. The help of `new-mem-atom` does state its minimum of ten keywords.

## Task

`memgrep` belongs to the janitor plugin. This card holds the evidence; a report to its owner is the USER's call. Until then the working rule is: a page description needs at least 15 phrases separated by ` / `.

## Acceptance

- [x] The help states the minimum, or the report is filed or declined by the USER.

## Evidence

- 2026-12-25: memgrep new-mem-topic --help says: At least 15 distinct phrases separated by a slash are required.

## Approval log

- 2026-11-18T09:07:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:11:25+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
