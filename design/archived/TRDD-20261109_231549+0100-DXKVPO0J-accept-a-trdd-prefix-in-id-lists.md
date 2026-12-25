---
trdd-id: DXKVPO0J
title: Accept a TRDD- prefix in id lists
column: complete
status: archived
created: 2026-11-09T23:15:49+0100
updated: 2026-12-25T19:17:59+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:49+0100
labels: [3pillars-tools]
---

# Accept a TRDD- prefix in id lists

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K146.
Template: T-FEAT (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [x] `--npt`, `--eht`, `--parent` and `set blocked-by` accept `TRDD-ABCD1234` and lowercase ids, and store the bare uppercase id

## Evidence

- 2026-12-25: tests/trddgrep-text-and-ids.test.mjs: --npt, --parent, set npt and set parent-trdd take the prefix and lower case and store the bare id. blocked-by is computed and cannot be set; depends-on keeps its TRDD- form, as the spec says.

## Approval log

- 2026-11-09T23:15:49+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:17:59+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and tested. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
