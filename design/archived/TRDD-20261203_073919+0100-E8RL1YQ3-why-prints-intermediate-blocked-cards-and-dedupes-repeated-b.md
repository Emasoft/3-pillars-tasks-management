---
trdd-id: E8RL1YQ3
title: why prints intermediate blocked cards and dedupes repeated blockers
column: complete
status: archived
created: 2026-12-03T07:39:19+0100
updated: 2026-12-03T07:39:26+0100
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
approval-datetime: 2026-12-03T07:39:19+0100
---

# why prints intermediate blocked cards and dedupes repeated blockers

From GitHub issue #14 (reported against ai-maestro 0.29.0). Verified on the shipped bundle 2026-12-03 in an isolated scratch corpus: why reaches the current script (src/scripts/trddgrep.mjs printChain), prints each intermediate blocked card as its own row, and prints a blocker named in both npt: and blocked-by: once.

## Approval log

- 2026-12-03T07:39:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T07:39:26+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Acceptance

- [x] An intermediate blocked card is printed as its own row in the why tree.
- [x] A blocker named in both npt: and blocked-by: prints once.
- [x] The ROOT CAUSE summary is unchanged.
