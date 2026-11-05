---
trdd-id: 42IJUC7M
title: in-process library tests run with the real HOME
column: backburner
status: tasked
created: 2026-11-05T03:36:17+0100
updated: 2026-11-05T03:36:17+0100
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
---

# in-process library tests run with the real HOME

Item 12 (staging list v4, 2026-11-04, bugfix). Tests 85, 86 and s4 in tests/write-verbs-parse-error.test.mjs bundle the store into the test process, so HOME is the real home. A check after a mutation run found nothing written under ~/.claude/3-pillars or ~/.claude/projects (orch-read). Proposed: set process.env.HOME to the temp dir in those tests, restoring it in finally.

## Approval log

- 2026-11-05T03:36:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
