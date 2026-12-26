---
trdd-id: QPX9887D
title: find out how the auto-commit of the janitor got past ten findings of the bug scanner
column: backburner
status: tasked
created: 2026-12-26T15:58:17+0100
updated: 2026-12-26T15:58:17+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T15:58:17+0100
---

# find out how the auto-commit of the janitor got past ten findings of the bug scanner

On 2026-12-26 a commit by hand of hooks/design-guard/logic.ts was refused by UBS for ten critical findings. The same file at c5574704 has nine of them, and that commit was made by the janitor's auto-commit. Its source says that it runs the hooks of the repository and never skips them, so the reason is not known. One idea, not tested: it commits through an index of its own, and the scanner may look at the usual one and find nothing staged.

## Acceptance

- [ ] the cause is shown by a trial in a scratch repository, and an issue is filed in the repository that owns the fault
- [ ] the files that auto-commits brought into this branch are scanned before the release

## Approval log

- 2026-12-26T15:58:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
