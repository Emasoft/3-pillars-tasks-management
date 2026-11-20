---
trdd-id: P2NBEZXD
title: scripts install-rules.sh is tracked without the executable bit
column: backburner
status: tasked
created: 2026-11-20T03:08:22+0100
updated: 2026-11-20T03:08:22+0100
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
approval-datetime: 2026-11-20T03:08:22+0100
---

# scripts install-rules.sh is tracked without the executable bit

## Issue
CPV 5.23.2 reports MAJOR "Shell script not executable: install-rules.sh (scripts/install-rules.sh)" (reports_dev/cpv-agent/gate12-scratch/r-after-release.txt (CPV 5.23.2, remote_validation.py plugin --strict, 2026-11-20; lines read by the main session), line 139). The file is tracked without the executable bit.
## Task
Set the executable bit in git (git update-index --chmod=+x) if the script is meant to be run directly, or state why it is only sourced and give CPV the reason; check what calls it first.
## Acceptance
- [ ] scripts/install-rules.sh is tracked as 100755, or the reason it must not be is recorded, and a CPV --strict run no longer reports it.

## Approval log

- 2026-11-20T03:08:22+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
