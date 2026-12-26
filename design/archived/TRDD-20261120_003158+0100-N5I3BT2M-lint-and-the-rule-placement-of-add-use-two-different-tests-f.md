---
trdd-id: N5I3BT2M
title: lint and the rule placement of add use two different tests for a PRRD tier heading
column: complete
status: archived
created: 2026-11-20T00:31:58+0100
updated: 2026-12-26T06:55:39+0100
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
approval-datetime: 2026-11-20T00:31:58+0100
implementation-commits: [cb32da3f, 72105d8d, 35f79b28]
---

# lint and the rule placement of add use two different tests for a PRRD tier heading

## Issue
Two code paths decide where a PRRD tier section is, and they disagree (read by the main session at 33b797a). `tierInsertion` in `src/lib/pillar/cli.ts` (used by `add`, `promote`, `demote`) takes a heading as a tier heading when it is outside a fenced code block, starts with `## ` and matches `/GOLDEN/i` or `/SILVER/i`. The letter-section check in `lintPillarLines` (`src/lib/pillar/edit-guard.ts`) takes it only when the line equals `PRRD_TIER_HEADING.golden` or `.silver` exactly (one trailing carriage return ignored), and it does not skip fenced code. So a hand-written heading such as `## GOLDEN rules` places rules for `add` but leaves lint with no section, and a quoted `## 🥈 SILVER` heading inside a fenced example switches the lint section.
## Task
One exported predicate decides a tier heading for both paths, fenced lines skipped in both; test a non-constant heading and a fenced heading in each path.
## Acceptance
- [x] `add` and lint agree on the tier section of every line, for a non-constant tier heading and for a heading inside a fenced code block, and a test covers both cases.

## Notes

- 2026-12-26: prrdTierOfHeading in src/lib/pillar/kinds.ts is the one predicate; a rule inside a quoted anatomy belongs to the heading quoted with it.

## Approval log

- 2026-11-20T00:31:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T06:55:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
