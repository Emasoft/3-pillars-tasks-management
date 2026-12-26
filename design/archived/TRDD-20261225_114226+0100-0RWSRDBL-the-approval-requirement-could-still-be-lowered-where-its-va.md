---
trdd-id: 0RWSRDBL
title: the approval requirement could still be lowered where its value was hard to read
column: complete
status: archived
created: 2026-12-25T11:42:26+0100
updated: 2026-12-25T16:40:39+0100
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
approval-datetime: 2026-12-25T11:42:26+0100
---

# the approval requirement could still be lowered where its value was hard to read

The rule of TRDD-9WAVSETD (commit c7dfb5d2, in no release yet) refused a lower min-approval-requirement only when the old value was exactly an authority. The search of TRDD-URQRFLRO found two ways around it on 2026-12-25: a stray second line that was folded into the value (`user more`), and a value that cannot be read because the header is broken there. TRDD-9WAVSETD is archived, so the correction has this card.

## Done when

- [x] of an old text that is no authority the highest one in it counts, and of a value that cannot be read its lines do; tests hold both
- [x] the refusal, the help, the field reference and docs/header-guard.md say that --approver user is a claim that nobody checks
Evidence, 2026-12-25: tests/approval-floor-lowering.test.mjs (through the command) and tests/biark-header-guard.test.mjs hold both kinds of value, and fail when the rule is taken out. The refusal, the help, rules/references/trdd-design-tasks-full.md and docs/header-guard.md say that the order of the user is a claim and that nobody checks who types it.

## Approval log

- 2026-12-25T11:42:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T16:40:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. decided, built and tested; every box is met. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
