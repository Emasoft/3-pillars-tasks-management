---
trdd-id: YEQ6XT3E
title: env and the build disagree when the PROJECT index is already tracked
column: todo
status: tasked
created: 2026-11-03T21:11:41+0100
updated: 2026-11-03T21:11:41+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:41+0100
---

# env and the build disagree when the PROJECT index is already tracked

src/lib/pillar/index-decision.ts:101-104: predict answers index when the ignore line is absent without check-ignore, while build writes the line then check-ignore refuses a tracked index (code read). Confirm the intended behaviour against plan DD2 first; env must stay write-free (it may run check-ignore read-only).

## Done when
- [ ] DD2 re-read and the decision recorded here
- [ ] env and build agree on a tracked-index fixture
- [ ] test

## Approval log

- 2026-11-03T21:11:41+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
