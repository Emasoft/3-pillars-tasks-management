---
trdd-id: RQQ9UCSD
title: set blocked-by on a card already blocked accepts a done or missing blocker
column: complete
status: archived
created: 2026-12-23T01:53:06+0100
updated: 2026-12-23T07:24:49+0100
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
approval-datetime: 2026-12-23T01:53:06+0100
---

# set blocked-by on a card already blocked accepts a done or missing blocker

Found by the review on 2026-12-23. TRDD-UALRVLPL (archived) refuses a done or missing blocker when a card enters blocked, and says itself that a card already in blocked is not gated. Run on a scratch card in blocked: set blocked-by with one complete card exits 0. The ticked box of UALRVLPL about lint after a successful set does not hold for this case; lint reports the finding afterwards.
Also from that review: the box of TRDD-8SX41SOY says any open column. Five columns were run by hand and the tests cover todo and dev; a test over every open column belongs here.

## Acceptance

- [~] ~~set blocked-by on a card in blocked refuses the same lists as on an open card and leaves the card byte-identical; a test holds it~~ set blocked-by is refused on every TRDD since TRDD-AU86L20O
- [x] a test sets an open dependency on a TRDD in every open column of the board (tests/depends-on.test.mjs)

## Approval log

- 2026-12-23T01:53:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:24:49+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; see the commits that name this TRDD.
