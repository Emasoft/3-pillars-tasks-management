---
trdd-id: TE0ZNT46
title: five tests fail at HEAD
column: backburner
status: tasked
created: 2026-12-03T14:23:30+0100
updated: 2026-12-03T14:23:30+0100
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
approval-datetime: 2026-12-03T14:23:30+0100
---

# five tests fail at HEAD

All five reproduce in a clean detached worktree at HEAD (b9159b4), so none is caused by the session's commits. (1) tests/authority-help.test.mjs: the MUTATING_VERB_USAGE entry for new is missing, so the usage text names --authority and --min-approval as ROLE. (2) tests/cross-scope-refs.test.mjs cases (n), (o), (q): LOCAL cards blocked by OPEN PROJECT cards are not handled as the tests expect in next/roots/why. (3) tests/atomic-write-async-contract.test.mjs: TRDD-Z5EVXV2O 'reports an edit write independently of requested lines'. Current full suite: 1085 pass, 5 fail.

## Approval log

- 2026-12-03T14:23:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
