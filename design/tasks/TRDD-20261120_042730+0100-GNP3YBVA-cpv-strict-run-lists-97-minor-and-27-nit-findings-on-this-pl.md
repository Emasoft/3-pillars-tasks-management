---
trdd-id: GNP3YBVA
title: CPV strict run lists 97 MINOR and 27 NIT findings on this plugin which block the publish
column: backburner
status: tasked
created: 2026-11-20T04:27:30+0100
updated: 2026-11-20T04:27:30+0100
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
approval-datetime: 2026-11-20T04:27:30+0100
---

# CPV strict run lists 97 MINOR and 27 NIT findings on this plugin which block the publish

## Issue
The CPV 5.23.2 run reports_dev/cpv-agent/gate12-scratch/r-after-release.txt (remote_validation.py plugin --strict, 2026-11-20) ends with SUMMARY: CRITICAL=1 MAJOR=8 MINOR=97 NIT=27 WARNING=14. CPV's own comments say both levels block --strict: the RC-6 comment in cpv_validation_common.scan_file_for_absolute_paths says "a MINOR blocks `--strict` (exit 3)", and the #101 sentinel block of cpv_skillaudit_native says a NIT "blocks `--strict`". TRDD-VA8SPL2P, TRDD-P2NBEZXD and TRDD-Q6SYYE86 cover only the CRITICAL and MAJOR lines, so the publish (TRDD-P3A58658) stays blocked after they close.
## Task
Read every MINOR and NIT line of that run whole, group them by rule, and decide each group: fix a real defect, or report a CPV false positive. Confirm the exit rule of --strict from the CPV source first.
## Acceptance
- [ ] The --strict exit rule for MINOR and NIT is confirmed from CPV source, with file and line.
- [ ] Every MINOR and NIT line is listed by rule with a decision, and a CPV --strict run reports no MINOR or NIT finding that this plugin can fix.

## Approval log

- 2026-11-20T04:27:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
