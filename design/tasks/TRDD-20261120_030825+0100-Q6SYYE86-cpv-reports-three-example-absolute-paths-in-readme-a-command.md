---
trdd-id: Q6SYYE86
title: CPV reports three example absolute paths in README, a command and sqlite-loader
column: backburner
status: tasked
created: 2026-11-20T03:08:25+0100
updated: 2026-11-20T03:08:25+0100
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
approval-datetime: 2026-11-20T03:08:25+0100
---

# CPV reports three example absolute paths in README, a command and sqlite-loader

## Issue
CPV 5.23.2 reports three MAJOR absolute-path findings (reports_dev/cpv-agent/gate12-scratch/r-after-release.txt (CPV 5.23.2, remote_validation.py plugin --strict, 2026-11-20; lines read by the main session), lines 172-187): '/usr/local...' at README.md:24 and commands/3p-uninstall-rules.md:14, and 'C:\Users\Jane...' at src/lib/pillar/sqlite-loader.ts:28. They look like example paths in prose and a comment, not paths the plugin uses.
## Task
Read each line. Reword an example so it no longer looks like a hard-coded path (a placeholder such as <prefix>/bin), or, if the path is needed as written, use the narrowest CPV suppression with the reason at the line.
## Acceptance
- [ ] None of the three lines is reported by a CPV --strict run, and each still says what it said.

## Approval log

- 2026-11-20T03:08:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
