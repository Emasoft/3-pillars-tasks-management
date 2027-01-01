---
trdd-id: A9097GP5
title: trddgrep edit can splice two versions of a line into one and corrupt a card silently
column: complete
status: archived
created: 2026-11-29T08:15:05+0100
updated: 2026-12-27T14:11:26+0100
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
implementation-commits: [9a12efb]
---

# trddgrep edit can splice two versions of a line into one and corrupt a card silently

From GitHub issue #7 (https://github.com/Emasoft/3-pillars-tasks-management/issues/7); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: overlaps TRDD-P9IH2CVH (the --expect substring matching this splice comes from); still reproduces on 0.2.4 (--expect BO on a line BODY wrote NEWDY).
- 2026-12-27T14:11:26+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the fix is in release 0.5.0 and issue 7 is closed. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Verification

2026-11-30 — GitHub #7 fixed locally in 9a12efb. Caller TRDD text edits now require the full line under lock before timestamp derivation. Prefix/interior and missing-updated regressions refuse without changing card bytes. The focused file passed 44/44 by the worker's test run; the main session reran the missing-updated regression (1/1) and checked the staged UBS exit (0). This is not shipment; GitHub issue #7 stays open.

## Notes

2026-12-27, tried with release 0.5.0: edit with --expect BO on a line BODY is refused (STALE, exit 2) and the line stays. GitHub issue 7 is closed since 2026-12-03.

## Acceptance

- [x] an edit whose expected text is only a part of the line is refused and the line stays as it was; tried with release 0.5.0 on 2026-12-27
