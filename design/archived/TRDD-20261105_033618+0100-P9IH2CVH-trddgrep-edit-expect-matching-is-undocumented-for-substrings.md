---
trdd-id: P9IH2CVH
title: trddgrep edit --expect matching is undocumented for substrings and CRLF lines
column: complete
status: archived
created: 2026-11-05T03:36:18+0100
updated: 2026-12-26T09:17:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:18+0100
implementation-commits: [cc66ec1e]
---

# trddgrep edit --expect matching is undocumented for substrings and CRLF lines

Found while preparing the card updates of 2026-11-04 (staging list v4, item 7(a)). The help and tests/edit-expect-flags.test.mjs do not document whether --expect matches a substring of the line or the whole line, nor how CRLF lines are compared. Spike: establish both behaviours and document them.

## Acceptance

- [x] the help says how --expect treats a line of a CRLF file, held by tests/edit-expect-flags.test.mjs

## Notes

- 2026-12-26: the comparison itself had tests before.

## Approval log

- 2026-11-05T03:36:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:17:54+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
