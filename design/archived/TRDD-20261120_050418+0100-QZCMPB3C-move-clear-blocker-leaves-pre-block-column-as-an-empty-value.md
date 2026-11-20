---
trdd-id: QZCMPB3C
title: move clear-blocker leaves pre-block-column as an empty value with a trailing space
column: complete
status: archived
created: 2026-11-20T05:04:18+0100
updated: 2026-11-20T05:56:54+0100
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
approval-datetime: 2026-11-20T05:04:18+0100
implementation-commits: [a9e83db]
---

# move clear-blocker leaves pre-block-column as an empty value with a trailing space

## Issue

`trddgrep move <id> testing --clear-blocker` on TRDD-VA8SPL2P (2026-11-20) left the frontmatter line `pre-block-column: `, an empty value followed by a space, by the report of the worker that ran it (reports_dev/sonnet-worker/gnp3-a/20261120_044950+0100-report2.md); the line is in commit 0fd24f4. The TRDD rules forbid trailing whitespace on a frontmatter data line, and a field whose job has ended should not stay behind as an empty value.

## Task

Find where a move writes pre-block-column when it clears a blocker. Make it drop the field; if a lint rule needs the field present, write it with no trailing whitespace instead, and say which rule. Repair the line on TRDD-VA8SPL2P with the fixed tool. Add a test.

## Acceptance

- [x] After `move <id> <column> --clear-blocker`, no frontmatter line of the card ends in whitespace, and a test covers it.

## Approval log

- 2026-11-20T05:04:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T05:30:01+0100 — column → dev by main-agent@3-pillars-tasks-management. fix dispatched.
- 2026-11-20T05:56:54+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fixed in a9e83db; test 5/5 by the main session.

## Notes

2026-11-20 main agent: fixed in a9e83db (5 cases in tests/qzcmpb3c-clear-blocker.test.mjs). The empty pre-block-column line on TRDD-VA8SPL2P is repaired at that card's close, with the fixed tool. `set <id> <field> ""` still writes a trailing space; that is TRDD-HWQ0GB8C.
