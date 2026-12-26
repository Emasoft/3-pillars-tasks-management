---
trdd-id: 42IJUC7M
title: in-process library tests run with the real HOME
column: complete
status: archived
created: 2026-11-05T03:36:17+0100
updated: 2026-12-26T05:51:13+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:17+0100
implementation-commits: [ccc10f95]
---

# in-process library tests run with the real HOME

Item 12 (staging list v4, 2026-11-04, bugfix). Tests 85, 86 and s4 in tests/write-verbs-parse-error.test.mjs bundle the store into the test process, so HOME is the real home. A check after a mutation run found nothing written under ~/.claude/3-pillars or ~/.claude/projects (orch-read). Proposed: set process.env.HOME to the temp dir in those tests, restoring it in finally.

## Acceptance

- [x] no case of tests/write-verbs-parse-error.test.mjs runs the library with the real HOME

## Notes

- 2026-12-26: the four cases that run the library in the test process have HOME set to the folder of the test and restored in finally.

## Approval log

- 2026-11-05T03:36:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:51:13+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
