---
trdd-id: 0PT9YJC7
title: a card that leaves a design review through blocked and returns to design gets no last-design-revision stamp
column: complete
status: archived
created: 2026-12-20T12:36:48+0100
updated: 2026-12-25T05:12:12+0100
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
approval-datetime: 2026-12-20T12:36:48+0100
implementation-commits: [fd4a2185]
---

# a card that leaves a design review through blocked and returns to design gets no last-design-revision stamp

Split off from TRDD-OBBPY6IC on 2026-12-20. Clause 3P-KAN-05 of the 3-pillars spec 4.0.0 says a return from design_ai_review or design_human_review to design MUST bump last-design-revision. OBBPY6IC made a direct move do it (commit 9241018). A card can go review, then blocked, then design, and nothing makes move return a blocked card to its review column first, so that route writes no stamp. Read from the card note of 2026-12-19, not run. Task: reproduce it on a scratch card, then decide whether move stamps on leaving blocked for design when pre-block-column was a design review. Acceptance: a test that fails before the fix.

## Decision

- 2026-12-25, main agent. Reproduced on a scratch card with the build of this branch: design_ai_review, then blocked by a dependency, then `move design --clear-blocker` left no stamp. Decided: `move` writes last-design-revision when the TRDD was held from a design review, in blocked or in failed. The order check already treats such a move as a return from that review, so both now read the same column.

## Acceptance

- [x] a test that fails before the fix: tests/move-gate.test.mjs, "a design review sends the card back to design through blocked or failed"; failed with no stamp before the change, passes after it (52 of 52 in the two move test files, commit fd4a2185)
- [x] a TRDD held from another column gets no stamp: same test, held from todo

## Approval log

- 2026-12-20T12:36:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T05:12:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. a defect with a known cause, fixed and tested in one step; the fix ships with the release after 0.4.0. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
