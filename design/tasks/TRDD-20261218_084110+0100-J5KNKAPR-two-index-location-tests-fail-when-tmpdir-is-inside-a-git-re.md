---
trdd-id: J5KNKAPR
title: two index-location tests fail when TMPDIR is inside a git repository
column: backburner
status: tasked
created: 2026-12-18T08:41:10+0100
updated: 2026-12-18T08:41:10+0100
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
approval-datetime: 2026-12-18T08:41:10+0100
---

# two index-location tests fail when TMPDIR is inside a git repository

Observed 2026-12-18: the two DD2 exit 128 tests of tests/index-location-gaps.test.mjs fail with TMPDIR inside the repository (25 pass 2 fail) and pass under /tmp (27 pass). The tests assume their scratch folder has no enclosing repository. Related card TRDD-MGRMNDCX.

## Approval log

- 2026-12-18T08:41:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
