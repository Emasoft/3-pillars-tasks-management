---
trdd-id: 0R9VX2LS
title: an index that cannot be opened for another reason than damage is thrown away
column: testing
status: tasked
created: 2026-12-27T00:32:35+0100
updated: 2026-12-27T13:19:14+0100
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
approval-datetime: 2026-12-27T00:32:35+0100
---

# an index that cannot be opened for another reason than damage is thrown away

Found by the review for TRDD-4RA6VW47 on 2026-12-27, read in the code and not run. openIndex treats every error but a busy one as damage: a full disk or a read error removes the index and builds it again, which makes a full disk worse. A cache, so no card is lost.

## Acceptance

- [ ] only errors that mean damage remove the index; on any other the tool answers from the files and names the error once, held by a test

## Approval log

- 2026-12-27T00:32:35+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T13:19:14+0100 — column → testing by main-agent@3-pillars-tasks-management. built in 99da066c; waits for the full suite of the release. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
