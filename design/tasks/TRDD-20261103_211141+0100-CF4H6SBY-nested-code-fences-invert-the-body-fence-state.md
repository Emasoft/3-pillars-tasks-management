---
trdd-id: CF4H6SBY
title: nested code fences invert the body fence state
column: todo
status: tasked
created: 2026-11-03T21:11:41+0100
updated: 2026-11-03T21:11:41+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:41+0100
---

# nested code fences invert the body fence state

src/lib/trdd-body.ts bodyStateClaimLines and acceptanceBoxes toggle on any line starting with ``` or ~~~, so a fence inside a ~~~~ or ```` block inverts the state: a box inside a code block was counted, a Status line inside one was reported as a body claim (proved under node strip-types).

## Done when
- [ ] fences are matched by marker character and length (CommonMark)
- [ ] tests for both functions

## Approval log

- 2026-11-03T21:11:41+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
