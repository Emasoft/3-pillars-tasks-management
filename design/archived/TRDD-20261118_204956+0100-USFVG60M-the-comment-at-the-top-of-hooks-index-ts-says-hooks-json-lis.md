---
trdd-id: USFVG60M
title: the comment at the top of hooks/index.ts says hooks.json lists it
column: complete
status: archived
created: 2026-11-18T20:49:56+0100
updated: 2026-12-25T19:12:04+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T20:49:56+0100
---

# the comment at the top of hooks/index.ts says hooks.json lists it

## Issue
Audit hooks note: `hooks/index.ts` lines 1-2 say "hooks.json lists only this file"; `hooks/hooks.json` lists only the two bash scripts.
## Task
Correct the comment to how the hooks module is loaded.
## Acceptance
- [x] The comment matches `hooks/hooks.json` and the loader.

## Evidence

- 2026-12-25: hooks/hooks.json holds modules: [./index.ts], which is what the comment at the top of hooks/index.ts says.

## Approval log

- 2026-11-18T20:49:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:12:04+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
