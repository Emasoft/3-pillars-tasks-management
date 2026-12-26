---
trdd-id: TP2D0KV5
title: A move that happens only if the card is still in the expected column
column: complete
status: archived
created: 2026-12-07T04:20:26+0100
updated: 2026-12-26T09:16:56+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T04:20:26+0100
implementation-commits: [cc66ec1e]
---

# A move that happens only if the card is still in the expected column

Asked by the Overseer session, 2026-12-07. Two sessions can each read a column and then move the same TRDD, and the second move overwrites the first without a message. For any other field the edit verb already compares the whole line under the document lock before it writes; move has no such check.

## Acceptance

- [x] move takes the expected current column and, when it differs, exits non-zero and writes nothing; a test holds it

## Notes

- 2026-12-26: move --expect-column C, compared under the lock on all four routes; class STALE, exit 2, nothing written. It protects a move that uses the flag; a move without it behaves as before.

## Approval log

- 2026-12-07T04:20:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:16:56+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
