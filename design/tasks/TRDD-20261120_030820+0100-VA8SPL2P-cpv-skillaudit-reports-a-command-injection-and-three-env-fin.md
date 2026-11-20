---
trdd-id: VA8SPL2P
title: CPV skillaudit reports a command injection and three env findings on this plugin
column: backburner
status: tasked
created: 2026-11-20T03:08:20+0100
updated: 2026-11-20T03:08:20+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-20T03:08:20+0100
---

# CPV skillaudit reports a command injection and three env findings on this plugin

## Issue
CPV 5.23.2 reports four skillaudit findings on this plugin, one CRITICAL and three MAJOR (reports_dev/cpv-agent/gate12-scratch/r-after-release.txt (CPV 5.23.2, remote_validation.py plugin --strict, 2026-11-20; lines read by the main session), lines 125-129):
- CRITICAL code_execution CMD_INJECTION, package.json:13
- MAJOR persistence ENV_INJECTION, .githooks/pre-commit:40
- MAJOR persistence CLAUDE_RESERVED_ENV_POISON (cross-plugin clobber), scripts/install-rules.mjs:167
- MAJOR reconnaissance ENV_RECON, scripts/find-node.sh:32
CPV --strict refuses to publish with a CRITICAL or MAJOR open, so they block TRDD-P3A58658.
## Task
Read each flagged line and its call path. For each: a real defect gets the smallest fix; a false positive gets the narrowest suppression CPV documents, with the reason at the line. Never relax the gate itself.
## Acceptance
- [ ] Each of the four findings is fixed or suppressed at its line with a stated reason, and a CPV --strict run lists none of them.

## Approval log

- 2026-11-20T03:08:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
