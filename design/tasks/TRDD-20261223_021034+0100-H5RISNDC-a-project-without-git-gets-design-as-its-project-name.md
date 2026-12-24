---
trdd-id: H5RISNDC
title: a project without Git gets design as its project name
column: testing
status: tasked
created: 2026-12-23T02:10:34+0100
updated: 2026-12-24T01:19:34+0100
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
approval-datetime: 2026-12-23T02:10:34+0100
---

# a project without Git gets design as its project name

Found 2026-12-23 while checking TRDD-3TO6TJQT. corpusProjectName in src/lib/pillar/prrd-init.ts takes the name of the checkout root, or of the design folder itself when there is no Git repository. So new in a folder without Git records created-by main-agent@design in every such project. With Git the name is right. Several tests use main-agent@design, and cards of such projects may carry it, so the approver check must go on accepting it.

## Acceptance

- [x] with no Git repository and no PRRD project-id, new and env name the folder that holds design, and the LOCAL root names its project too; cards that already say main-agent@design stay valid; tests hold it

## Evidence

- 2026-12-24: tests/new-author-preflight.test.mjs. Without Git: the folder that holds design, the folder of the project of an in-tree LOCAL root, and the folder name under ~\/.claude\/projects without its first dash (it spells the path of the project). main-agent@design is still accepted there; an invented name is refused, and inside a Git repository main-agent@design is refused as before.

## Approval log

- 2026-12-23T02:10:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
