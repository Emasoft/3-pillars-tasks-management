---
trdd-id: UCPMCQ7J
title: Avoid repeating the missing SQLite dependency warning in one session
column: backburner
status: tasked
created: 2026-12-02T17:12:09+0100
updated: 2026-12-03T07:24:18+0100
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
approval-datetime: 2026-12-02T17:12:09+0100
relevant-rules: [2.1, 3.1]
implementation-commits: [0e16706]
---

# Avoid repeating the missing SQLite dependency warning in one session

## Task
GitHub issue #38: https://github.com/Emasoft/3-pillars-tasks-management/issues/38

A long-running session without the native dependency repeatedly reports that better-sqlite3 is unavailable and falls back to the corpus walk. Unlike TRDD-OHT6VNEM, this concerns repeated CLI processes before setup can run, not loader precedence after setup.

Keep the usable corpus-walk fallback, report the setup problem once per session when a reliable session identity exists, and let a later call use SQLite after the normal setup succeeds. Do not install dependencies from an ordinary read command. Preserve other index error diagnostics and do not silence sessions whose identity is unknown. PRRD G2.1 and PRRD G3.1 apply.

## Acceptance checklist
- [x] Two separate CLI calls in the same known session with a missing native dependency fall back; only the first emits the setup warning.
- [x] A different session receives the warning, and a call without a reliable session identity does not silently suppress it.
- [ ] Restoring the dependency through documented setup restores indexed reads without changing the corpus; unrelated index faults still report diagnostics.

## Approval log

- 2026-12-02T17:12:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
