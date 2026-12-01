---
trdd-id: 7V9JS39O
title: trdd-graph has no legal spelling for a decision-only blocker on a blocked card
column: backburner
status: tasked
created: 2026-11-29T08:15:07+0100
updated: 2026-12-01T09:22:34+0100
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
approval-datetime: 2026-11-29T08:15:07+0100
---

# trdd-graph has no legal spelling for a decision-only blocker on a blocked card

From GitHub issue #13 (https://github.com/Emasoft/3-pillars-tasks-management/issues/13); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Verification

2026-12-01: Filtered validation with working bundle blob 6c9ba9433d66009beb84e1da5f1b0dbc7f4ff045 returned exit 0 and WARN BLOCKER-DECISION-PENDING and GRAPH-DECISION-BLOCKER for a synthetic decision-only blocker. An otherwise equivalent missing local reference returned exit 1 and ERROR GRAPH-UNKNOWN-BLOCKER. This verifies the diagnostic distinction for the pinned bundle, not an installed release or a lifecycle transition. Issue #13 remains open.
