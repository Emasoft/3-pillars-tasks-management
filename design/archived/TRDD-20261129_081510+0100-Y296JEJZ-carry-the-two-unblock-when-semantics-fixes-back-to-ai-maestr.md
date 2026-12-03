---
trdd-id: Y296JEJZ
title: carry the two unblock-when semantics fixes back to ai-maestro TRDD-2UPK4XZG
column: complete
status: archived
created: 2026-11-29T08:15:10+0100
updated: 2026-12-03T07:50:28+0100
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
approval-datetime: 2026-11-29T08:15:10+0100
---

# carry the two unblock-when semantics fixes back to ai-maestro TRDD-2UPK4XZG

From GitHub issue #24 (https://github.com/Emasoft/3-pillars-tasks-management/issues/24); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T07:50:28+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Acceptance

- [x] No unblock-when EVALUATOR ships in this repo (verified 2026-12-03: src/lib/trdd-doctor.ts only reads trdd: predicates as card references); the two semantics fixes are carried back to the ai-maestro detector (github issue #24, TRDD-2UPK4XZG).
- [x] Fix 1 recorded: a blocked-by hold must require a SHIPPED column (complete/completed/published/live), not any terminal one.
- [x] Fix 2 recorded: the blocker index must span tasks/, archived/, proposals/ (and any legacy refused/).

## Notes

2026-12-03: from GitHub issue #24. Also carried: the log: predicate must drop the partial first line of its 256 KiB tail window before matching. The index-across-folders half has a 3-pillars analogue here: trdd-doctor resolves refs across zones via byId, so only the ai-maestro detector needs the fix.
