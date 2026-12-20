---
trdd-id: FCWIA0YM
title: Edit leaves an already irregularly spread header value editable
column: complete
status: archived
created: 2026-12-18T13:08:44+0100
updated: 2026-12-20T13:33:00+0100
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
approval-datetime: 2026-12-18T13:08:44+0100
---

# Edit leaves an already irregularly spread header value editable

Listed as a limit by the BIARK6KN implementation worker 2026-12-18, read from the report, not reproduced. A nested mapping or a folded string that was already spread over lines may gain or change lines, because the spread rule excuses that key.

## Acceptance

- [x] the excuse for a header value that was already spread over lines is confirmed as a deliberate limit that cannot be created through the verbs (box added 2026-12-20 by the main agent; no code change)

## Notes

- 2026-12-20 decision, probed: through edit a plain key cannot be turned into a nested mapping (exit 2, value would be spread over several lines), so an already spread nested value exists only on a hand-written card; the 11685-line replay of BIARK6KN found no spread value in this corpus. biark-header-guard keeps a control that such a value stays editable on purpose. Guarded fields are compared on the parsed value, so a spread value of a non-guarded key gaining a line does not touch them. NOT probed: a hand-written spread card edited live to add a guarded key under it. Decided: accepted limit.

## Approval log

- 2026-12-18T13:08:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:33:00+0100 — COMPLETE by main-agent@3-pillars-tasks-management. accepted limit, not creatable through verbs; guarded case unprobed.
