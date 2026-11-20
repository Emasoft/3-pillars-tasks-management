---
trdd-id: IAS6HK53
title: the PRRD tier headings say golden is immutable to any agent and silver is revisable without USER approval
column: backburner
status: tasked
created: 2026-11-20T02:19:53+0100
updated: 2026-11-20T02:19:53+0100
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
---

# the PRRD tier headings say golden is immutable to any agent and silver is revisable without USER approval

## Issue
src/lib/pillar/kinds.ts:355-356 (PRRD_TIER_HEADING) makes init write '## 🥇 GOLDEN — set by the USER (immutable to any agent)' and '## 🥈 SILVER — revisable without USER approval'. The USER statement of 2026-11-20 (verbatim on TRDD-RJS52J9V) says the USER may ask an agent to add or change a golden rule, and defines silver rules as the derived rules and safeguards the agent adds. So 'immutable to any agent' is too strong, and 'revisable without USER approval' names only who may revise, not what a silver rule is. Found 2026-11-20 by the main agent while checking RJS52J9V increment 1: that increment had changed the example headings of the full reference, and edit-guard.ts:526 recognises a tier section only by exact equality with PRRD_TIER_HEADING (add matches /GOLDEN/i, see TRDD-N5I3BT2M), so the example was put back to the canonical text.
## Task
Decide new heading wording from the statement. Change PRRD_TIER_HEADING, make the section check of edit-guard accept the old and the new heading (every existing PRRD carries the old one), move this project's PRRD to the new heading through prrdgrep, update the full reference example and the tests that pin the heading.
## Acceptance
- [ ] init writes headings that agree with the 2026-11-20 statement, a PRRD with the old headings is still checked section by section, and a test shows both.

## Approval log

- 2026-11-20T02:19:53+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
