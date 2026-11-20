---
trdd-id: 1Y9H7QW3
title: CPV reports that the plugin ships its bundles beside their TypeScript sources
column: backburner
status: tasked
created: 2026-11-20T05:39:43+0100
updated: 2026-11-20T05:39:50+0100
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
approval-datetime: 2026-11-20T05:39:43+0100
---

# CPV reports that the plugin ships its bundles beside their TypeScript sources

## Issue
CPV 5.23.2 --strict (2026-11-20, bare clone of 649a7b9) reports MAJOR RC-BUILD-OUTPUT-SHIPS-SOURCE: dist/card-graph.mjs is build output and its source src/lib/pillar/card-graph.ts ships beside it. The same line is in the earlier run of 2026-11-20 02:53. The bin launchers run dist/*.mjs; src/ is kept for the build, check:dist and the tests.
## Task
Decide: (a) report it as a CPV false positive, or (b) stop shipping src/ in the installed plugin. Option (b) changes the publish layout, so it needs the USER's word.
## Acceptance
- [ ] The decision is recorded on this card.
- [ ] A CPV --strict run reports no RC-BUILD-OUTPUT-SHIPS-SOURCE, or the CPV issue is filed with the USER's word.

## Approval log

- 2026-11-20T05:39:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
