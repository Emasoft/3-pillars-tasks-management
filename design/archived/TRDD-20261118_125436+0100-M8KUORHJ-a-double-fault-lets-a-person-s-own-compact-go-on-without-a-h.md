---
trdd-id: M8KUORHJ
title: A double fault lets a person's own compact go on without a handoff
column: complete
status: archived
created: 2026-11-18T12:54:36+0100
updated: 2026-12-26T08:07:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:54:36+0100
implementation-commits: [7ff973b6]
---

# A double fault lets a person's own compact go on without a handoff

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 10), read, covered by tests 16 and 17 of `hooks/tests/handoffs.test.ts` only for the store being unreadable. The one case in which the mod refuses a compaction is a person's own `/compact` whose handoff could not be saved. When the switch store cannot be read at the same time (the hook throws outside its save), the catch handler passes the compaction on, and the person's `/compact` goes through without a handoff and without the reason. This follows the rule "a compaction is never refused because this mod failed"; the two rules meet here and the second wins without anyone having decided it.

## Task

Decide which rule wins when the mod itself fails on a person's own `/compact`: go on without a handoff (as built) or refuse with a plain reason. Record the decision on TRDD-0AL0B4Z0 and name it in the comment of the catch handler.

## Acceptance

- [x] The decision is recorded with who made it, and the comment of the catch handler states it.

## Notes

- 2026-12-26: decided by the main agent on this day: a mod that fails never holds back a person's own /compact, so it goes on without a handoff; the person is told that the handoff may be missing. The comment of the catch handler names this TRDD.

## Approval log

- 2026-11-18T12:54:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:07:07+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
