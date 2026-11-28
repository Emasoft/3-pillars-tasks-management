---
trdd-id: I2UILG91
title: TRDD-V77D8U7G line 61 names ensure-deps.sh as the copier of the manifests, which the deps function of the setup mod now is
column: todo
status: tasked
created: 2026-11-28T18:14:14+0100
updated: 2026-11-28T18:14:14+0100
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
approval-datetime: 2026-11-28T18:14:14+0100
---

# TRDD-V77D8U7G line 61 names ensure-deps.sh as the copier of the manifests, which the deps function of the setup mod now is

Found 2026-11-28 in the 5d sweep of TRDD-P0F9IGRW. TRDD-V77D8U7G line 61 states as a present fact that ensure-deps.sh copies only package.json and package-lock.json. After 5d the deps function of hooks/plugin-setup does that copy. Correct the line with trddgrep edit, keeping it dated.

## Approval log

- 2026-11-28T18:14:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
