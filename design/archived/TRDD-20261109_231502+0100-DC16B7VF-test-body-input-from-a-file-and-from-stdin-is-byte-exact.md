---
trdd-id: DC16B7VF
title: Test body input from a file and from stdin is byte-exact
column: complete
status: archived
created: 2026-11-09T23:15:02+0100
updated: 2026-12-25T19:17:46+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:02+0100
labels: [3pillars-tools]
---

# Test body input from a file and from stdin is byte-exact

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K145, eht derived: Test body input from a file and from stdin is byte-exact.
## Done when
- [x] Test body input from a file and from stdin is byte-exact

## Evidence

- 2026-12-25: tests/trddgrep-text-and-ids.test.mjs: a text with quotes, backticks, line breaks and characters outside ASCII arrives unchanged from a file and from stdin; the line breaks at its end fall away, as with a command substitution.

## Approval log

- 2026-11-09T23:15:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:17:46+0100 — COMPLETE by main-agent@3-pillars-tasks-management. tested. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
