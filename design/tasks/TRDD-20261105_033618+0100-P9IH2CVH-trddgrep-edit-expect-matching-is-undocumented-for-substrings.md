---
trdd-id: P9IH2CVH
title: trddgrep edit --expect matching is undocumented for substrings and CRLF lines
column: backburner
status: tasked
created: 2026-11-05T03:36:18+0100
updated: 2026-11-05T03:36:18+0100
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
---

# trddgrep edit --expect matching is undocumented for substrings and CRLF lines

Found while preparing the card updates of 2026-11-04 (staging list v4, item 7(a)). The help and tests/edit-expect-flags.test.mjs do not document whether --expect matches a substring of the line or the whole line, nor how CRLF lines are compared. Spike: establish both behaviours and document them.

## Approval log

- 2026-11-05T03:36:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
