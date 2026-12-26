---
trdd-id: IAS6HK53
title: the PRRD tier headings say golden is immutable to any agent and silver is revisable without USER approval
column: complete
status: archived
created: 2026-11-20T02:19:53+0100
updated: 2026-12-26T06:55:46+0100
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
approval-datetime: 2026-11-20T02:19:53+0100
implementation-commits: [cb32da3f, 72105d8d, 35f79b28]
---

# the PRRD tier headings say golden is immutable to any agent and silver is revisable without USER approval

## Issue
src/lib/pillar/kinds.ts:355-356 (PRRD_TIER_HEADING) makes init write '## 🥇 GOLDEN — set by the USER (immutable to any agent)' and '## 🥈 SILVER — revisable without USER approval'. The USER statement of 2026-11-20 (verbatim on TRDD-RJS52J9V) says the USER may ask an agent to add or change a golden rule, and defines silver rules as the derived rules and safeguards the agent adds. So 'immutable to any agent' is too strong, and 'revisable without USER approval' names only who may revise, not what a silver rule is. Found 2026-11-20 by the main agent while checking RJS52J9V increment 1: that increment had changed the example headings of the full reference, and edit-guard.ts:526 recognises a tier section only by exact equality with PRRD_TIER_HEADING (add matches /GOLDEN/i, see TRDD-N5I3BT2M), so the example was put back to the canonical text.
## Task
Decide new heading wording from the statement. Change PRRD_TIER_HEADING, make the section check of edit-guard accept the old and the new heading (every existing PRRD carries the old one), move this project's PRRD to the new heading through prrdgrep, update the full reference example and the tests that pin the heading.
## Acceptance
- [x] init writes headings that agree with the 2026-11-20 statement, a PRRD with the old headings is still checked section by section, and a test shows both.

## Notes

- 2026-12-26: golden: orders of the USER, changed only on the USER's order; silver: derived safeguards, revisable without USER approval. Every reader takes both wordings. The PRRD of this project keeps its old headings for now: the released 0.4.0 knows only those, so a change before the next release would blind its lint.

## Approval log

- 2026-11-20T02:19:53+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T06:55:46+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
