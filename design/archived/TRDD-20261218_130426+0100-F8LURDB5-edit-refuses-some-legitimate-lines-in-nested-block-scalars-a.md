---
trdd-id: F8LURDB5
title: Edit refuses some legitimate lines in nested block scalars and flow lists
column: complete
status: archived
created: 2026-12-18T13:04:26+0100
updated: 2026-12-25T16:40:11+0100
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
approval-datetime: 2026-12-18T13:04:26+0100
---

# Edit refuses some legitimate lines in nested block scalars and flow lists

Code review of BIARK6KN 2026-12-18, report in reports_dev/code-reviewer. Observed. The line shape rule excuses block scalar bodies of top level keys only, and refuses an edit of the first line of an existing multi line flow list.

## Acceptance

- [x] decided: a value over several lines is not edited line by line, because no single line of it can be judged; the refusal now names set, which writes the whole value on one line. A test holds the refusal, the hint and that set does it. A block inside a block is no field of a TRDD.

## Approval log

- 2026-12-18T13:04:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T16:40:11+0100 — COMPLETE by main-agent@3-pillars-tasks-management. decided, built and tested; every box is met. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
