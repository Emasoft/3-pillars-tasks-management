---
trdd-id: GBWYK8AD
title: Read card bodies from a file or stdin
column: complete
status: archived
created: 2026-11-09T23:15:48+0100
updated: 2026-12-25T19:21:53+0100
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
eht: [DC16B7VF]
labels: [3pillars-tools]
---

# Read card bodies from a file or stdin

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K145.
Template: T-FEAT (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [x] `new --body-file <p>`, `new --body -` and `append <id> <heading> -` give the same card as `--body "$(cat p)"`

## Evidence

- 2026-12-25: new --body-file, new --body - and append with -, in commit ec344c24; tests/trddgrep-text-and-ids.test.mjs compares the TRDDs with those made by --body.

## Approval log

- 2026-11-09T23:15:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:21:53+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and tested. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
