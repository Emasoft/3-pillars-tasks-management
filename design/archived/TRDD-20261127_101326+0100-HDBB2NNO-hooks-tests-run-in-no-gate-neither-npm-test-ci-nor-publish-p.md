---
trdd-id: HDBB2NNO
title: hooks tests run in no gate - neither npm test, CI nor publish.py runs hooks/tests/*.test.ts
column: complete
status: archived
created: 2026-11-27T10:13:26+0100
updated: 2026-12-03T15:06:38+0100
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
approval-datetime: 2026-11-27T10:13:26+0100
---

# hooks tests run in no gate - neither npm test, CI nor publish.py runs hooks/tests/*.test.ts

The 11 files under hooks/tests/*.test.ts run only under claude plugin test. npm test, the pytest shim tests/test_node_suite.py, CI and publish.py never run them, so a regression in a mod ships green. Found by the CPV phase-1 run of TRDD-P3A58658 (report reports/cpv-agent/20261127_092246+0100-publish-pipeline-phase1.md section 4F). Fix: wire them into a gate that CI and publish.py run.

## Approval log

- 2026-11-27T10:13:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T15:06:38+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Acceptance

- [x] hooks/tests/*.test.ts run in a gate that CI and publish.py run (npm run test:hooks, called by tests/test_node_suite.py).
