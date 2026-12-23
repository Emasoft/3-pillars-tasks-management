---
trdd-id: UZHWZT9D
title: trddgrep edit help does not say that two edits of one line in one batch are refused
column: complete
status: archived
created: 2026-11-29T08:15:11+0100
updated: 2026-12-03T07:38:24+0100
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
approval-datetime: 2026-11-29T08:15:11+0100
implementation-commits: [f1e552e]
---

# trddgrep edit help does not say that two edits of one line in one batch are refused

From GitHub issue #25 (https://github.com/Emasoft/3-pillars-tasks-management/issues/25); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: reproduced on 0.2.4 (two edits of one line exit 2, two edits target line N); related TRDD-P9IH2CVH.
- 2026-12-03T07:38:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Verification

- 2026-11-30: The local fix in f1e552e documents the existing duplicate-line refusal. The bundle rebuilt, bundle parity passed, and the targeted regression passed 1/1. The checkout launcher printed the full new sentence pair with the same four-space indent as the preceding atomicity line. GitHub issue #25 remains open pending release.
2026-12-03: `bin/trddgrep.mjs help` already prints "A batch accepts at most one edit per line. Re-read before editing the same line again." under the edit triple. The overlapping-range suggestion is a separate design change, not required by the issue.

## Acceptance

- [x] Document that a batch accepts at most one edit per line. Verified locally in f1e552e; see Verification.
- [x] The help states that a batch accepts at most one edit per line, and to re-read before editing the same line again (verified on the shipped bundle, 2026-12-03).
