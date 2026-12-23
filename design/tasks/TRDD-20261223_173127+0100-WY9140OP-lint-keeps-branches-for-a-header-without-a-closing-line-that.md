---
trdd-id: WY9140OP
title: lint keeps branches for a header without a closing line that the reader now refuses
column: backburner
status: tasked
created: 2026-12-23T17:31:27+0100
updated: 2026-12-23T17:31:27+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T17:31:27+0100
---

# lint keeps branches for a header without a closing line that the reader now refuses

## Task

Since TRDD-BIARK6KN (R6) the reader refuses a TRDD whose header has no closing line, and lint reports it as UNPARSEABLE. `src/lib/trdd-doctor.ts` still has text for such a TRDD in the rules on `status` and `scope`, and a comment in the fixer that says it is reached. No test reaches these branches any more, as far as the change of tests/scope-classifier.test.mjs shows; that they are unreachable is read from the code, not proven.

## Acceptance

- [ ] it is shown for each branch whether a TRDD or another document can still reach it
- [ ] the unreachable ones are gone, and the comment in the fixer says what is true

## Approval log

- 2026-12-23T17:31:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
