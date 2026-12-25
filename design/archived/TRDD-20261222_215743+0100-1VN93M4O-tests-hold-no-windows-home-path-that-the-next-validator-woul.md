---
trdd-id: 1VN93M4O
title: tests hold no Windows home path that the next validator would report
column: complete
status: archived
created: 2026-12-22T21:57:43+0100
updated: 2026-12-24T21:54:41+0100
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
approval-datetime: 2026-12-22T21:57:43+0100
---

# tests hold no Windows home path that the next validator would report

GitHub issue 68, from the CLAUDE-PLUGIN-VALIDATION project on 2026-12-22. The next validator release reads doubled backslashes too. It listed five lines of three hook test files of 0.2.4.

## Acceptance

- [x] no tracked file holds a Windows home path with doubled backslashes and a login that is not a placeholder

## Evidence

- 2026-12-24: released in 0.3.0; the strict check of v5.32.1 exits 0 on it. A later version of the check was not run. Issue 68 is answered and closed.

## Approval log

- 2026-12-22T21:57:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:54:34+0100 — column → ai_review. The work was done before the release; the evidence was read again by the main agent.
- 2026-12-24T21:54:41+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
