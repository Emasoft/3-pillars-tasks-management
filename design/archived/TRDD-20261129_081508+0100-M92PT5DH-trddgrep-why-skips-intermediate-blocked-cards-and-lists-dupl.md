---
trdd-id: M92PT5DH
title: trddgrep why skips intermediate blocked cards and lists duplicated blockers
column: complete
status: archived
created: 2026-11-29T08:15:08+0100
updated: 2026-12-26T09:18:13+0100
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
approval-datetime: 2026-11-29T08:15:08+0100
implementation-commits: [cc66ec1e]
---

# trddgrep why skips intermediate blocked cards and lists duplicated blockers

From GitHub issue #14 (https://github.com/Emasoft/3-pillars-tasks-management/issues/14); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Acceptance

- [x] why shows every blocked TRDD on the way and each blocker once, held by tests/depends-on.test.mjs

## Notes

- 2026-12-26: the code was right since issue 14 was fixed; the test was missing.

## Approval log

- 2026-11-29T08:15:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:18:13+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
