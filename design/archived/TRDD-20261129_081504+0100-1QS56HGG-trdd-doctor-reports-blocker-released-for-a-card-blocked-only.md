---
trdd-id: 1QS56HGG
title: trdd-doctor reports BLOCKER-RELEASED for a card blocked only by an external gh issue
column: complete
status: archived
created: 2026-11-29T08:15:04+0100
updated: 2026-12-25T19:12:35+0100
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
approval-datetime: 2026-11-29T08:15:04+0100
implementation-commits: [dd2f9ac]
---

# trdd-doctor reports BLOCKER-RELEASED for a card blocked only by an external gh issue

From GitHub issue #3 (https://github.com/Emasoft/3-pillars-tasks-management/issues/3); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:12:35+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Verification

2026-11-30: Both GitHub-blocker tests reproduced the false BLOCKER-RELEASED finding on the old bundle. The fixed bundle passed both regressions and both existing local-blocker controls (4 passed, 0 failed). Verified locally; issue #3 remains open pending release.

## Evidence

- 2026-12-25: tried on a scratch TRDD that names only a GitHub issue in blocked-by: lint reports GRAPH-EXTERNAL-BLOCKER and no BLOCKER-RELEASED.

## Acceptance

- [x] what this TRDD asks for is there
