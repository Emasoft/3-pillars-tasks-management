---
trdd-id: KG9AJOQ2
title: trddgrep move refuses to archive a card with no acceptance checklist, a state a card can reach
column: backburner
status: tasked
created: 2026-11-29T08:15:05+0100
updated: 2026-12-02T10:37:47+0100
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
approval-datetime: 2026-11-29T08:15:05+0100
implementation-commits: [6401399, 9d0254a, bcdcba9]
---

# trddgrep move refuses to archive a card with no acceptance checklist, a state a card can reach

From GitHub issue #4 (https://github.com/Emasoft/3-pillars-tasks-management/issues/4); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Verification

- 2026-12-02 — Earlier scratch CLI checks distinguished an absent checklist from an Acceptance section without parseable boxes on both in-place and archive completion routes. A separate direct smoke on the checklist-enabled scratch bundle passed eight cases: three saves checked checklist placement, inline syntax and body-only compatibility; five invalid inputs were refused with no new card in the corpus zones. The checked-in regression did not land. No shipped-bundle or installation claim.
