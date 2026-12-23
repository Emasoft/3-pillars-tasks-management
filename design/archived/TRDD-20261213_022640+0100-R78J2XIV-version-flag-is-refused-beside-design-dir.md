---
trdd-id: R78J2XIV
title: version flag is refused beside design-dir
column: complete
status: archived
created: 2026-12-13T02:26:40+0100
updated: 2026-12-20T12:40:42+0100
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
approval-datetime: 2026-12-13T02:26:40+0100
implementation-commits: [9b7bdae, 4366e7c]
---

# version flag is refused beside design-dir

Measured 2026-12-13 on this branch: trddgrep --design-dir DIR --version exits 2 with unknown option --version; --version alone works. First seen on TRDD-20HF9816.

## Acceptance

- [x] --version beside --design-dir prints the version and exits 0, probed live on 2026-12-20 on the branch build (output: 3-pillars-tasks-management 0.2.4). Checklist added 2026-12-20 by the main agent: the card had none. No named test file was checked for this probe, so the evidence is the live run.

## Approval log

- 2026-12-13T02:26:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-13T03:23:55+0100 — column → dev. a worker is implementing the fix for GitHub issue 61; moved straight from backburner.
- 2026-12-13T05:32:05+0100 — column → testing. implemented and single test files pass; full suite runs before the push.
- 2026-12-20T12:40:42+0100 — COMPLETE by main-agent@3-pillars-tasks-management. version flag works beside design-dir, probed live with exit 0; checklist added.
