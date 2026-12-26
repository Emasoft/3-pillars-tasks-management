---
trdd-id: 2TLAWBAP
title: Add trddgrep cat
column: complete
status: archived
created: 2026-11-09T23:15:48+0100
updated: 2026-12-25T19:21:45+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:48+0100
eht: [ESUWJ69S]
labels: [3pillars-tools]
---

# Add trddgrep cat

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K143.
Template: T-FEAT (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [x] `trddgrep cat <id>` prints the card file byte for byte; it resolves the same file as `show` and names other copies on stderr
## Steps
- (1) Tests: cmp on CRLF, BOM, invalid UTF-8, no final newline and empty cards; an unknown id exits 1.
  Gate: they fail.
- (2) Implement.
  Gate: they pass on Node 22 and 26.

## Evidence

- 2026-12-25: trddgrep cat, in commit ec344c24; tests/trddgrep-text-and-ids.test.mjs compares seven kinds of files byte for byte.

## Approval log

- 2026-11-09T23:15:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:21:45+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and tested. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
