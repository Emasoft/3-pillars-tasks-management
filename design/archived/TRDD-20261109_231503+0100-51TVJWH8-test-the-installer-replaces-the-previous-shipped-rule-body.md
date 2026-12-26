---
trdd-id: 51TVJWH8
title: Test the installer replaces the previous shipped rule body
column: complete
status: archived
created: 2026-11-09T23:15:03+0100
updated: 2026-12-26T17:01:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:03+0100
labels: [3pillars-tools]
---

# Test the installer replaces the previous shipped rule body

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K147, eht derived: Test the installer replaces the previous shipped rule body.
## Done when
- [x] Test the installer replaces the previous shipped rule body

## Notes

2026-12-26, tried for real in an empty configuration folder: a session with the tree of the released 0.4.0 installed the three rules; a second session with the tree of 0.5.0 replaced all three with its own text and made no backup, because nobody had changed them. An edited copy is backed up first; that is held by hooks/tests/plugin-setup-rules-io.test.ts, and the choice between the two by the decideRule tests in hooks/tests/plugin-setup-logic.test.ts.

## Approval log

- 2026-11-09T23:15:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T17:01:07+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the upgrade was tried with both versions and works. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
