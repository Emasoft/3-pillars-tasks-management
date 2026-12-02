---
trdd-id: 66992HZS
title: trddgrep edit reports a missing --at-line only after assembling and validating the whole edit
column: backburner
status: tasked
created: 2026-11-29T08:15:05+0100
updated: 2026-12-02T20:07:03+0100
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
approval-datetime: 2026-11-29T08:15:05+0100
implementation-commits: [b2add81]
---

# trddgrep edit reports a missing --at-line only after assembling and validating the whole edit

From GitHub issue #5 (https://github.com/Emasoft/3-pillars-tasks-management/issues/5); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Verification

- 2026-11-30: Local fix b2add81 rejects omitted line numbers before corpus validation, registration, or target lookup. Implicit discovery and the LOCAL guard still come first. The focused regression passed 1/1, bundle parity and typecheck passed, and the checkout launcher returned exit 2 with the missing-line diagnostic for a nonexistent explicit corpus. Not released.

## Acceptance

- [x] Reject a missing --at-line before corpus validation, registration, or target lookup. Verified locally in b2add81; see Verification.
