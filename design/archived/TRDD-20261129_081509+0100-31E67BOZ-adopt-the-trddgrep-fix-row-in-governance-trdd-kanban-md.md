---
trdd-id: 31E67BOZ
title: adopt the trddgrep fix row in governance-trdd-kanban.md
column: cancelled
status: archived
created: 2026-11-29T08:15:09+0100
updated: 2026-12-26T03:20:43+0100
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
approval-datetime: 2026-11-29T08:15:09+0100
---

# adopt the trddgrep fix row in governance-trdd-kanban.md

From GitHub issue #17 (https://github.com/Emasoft/3-pillars-tasks-management/issues/17); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: conflicts with TRDD-YRUHOPQ9 (the yarn trdd:fix script does not exist) and TRDD-KNXQ5OYR (plans to drop it from governance-trdd-kanban.md); decide the direction before acting.
- 2026-12-26T03:20:43+0100 — CANCELLED by main-agent@3-pillars-tasks-management. covered by TRDD-KNXQ5OYR.

## Notes

- 2026-12-01 — Local commit `abe7209` documents the supported one-card repair in `rules/references/trdd-design-tasks-full.md`. On the checkout bundle, `trddgrep fix --help` exited 0 and showed both the ID and `--path` forms with `--dry-run`. Neither the candidate source tree nor v0.2.4 ships the requested governance file. The reference does not advertise the unavailable batch script. This is not a shipped fix; general help is tracked by TRDD-YRUHOPQ9, and the release check remains open.
- 2026-12-26: GitHub issue 17 is closed as not planned. The change of the two rule files of the USER is proposed as a whole under TRDD-KNXQ5OYR.
