---
trdd-id: UALRVLPL
title: set blocked-by does not park a card on a blocker that is already done
column: backburner
status: tasked
created: 2026-12-07T12:15:11+0100
updated: 2026-12-07T12:15:22+0100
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
approval-datetime: 2026-12-07T12:15:11+0100
npt: []
relevant-rules: [83]
---

# set blocked-by does not park a card on a blocker that is already done

Found 2026-12-07 by the main agent after TRDD-8SX41SOY (555bb13), on a scratch copy: set G16IRDB1 blocked-by "[TRDD-4JWNJQEE]" (an archived complete card) moved the card to blocked, and lint then reported BLOCKER-RELEASED, BLOCKED-WITHOUT-PROBE and GRAPH-DANGLING-BLOCKER errors. Fix: move to blocked only when at least one ref is open; refuse a blocker list that is all done or unresolvable, with the lint reason, and leave the card byte-identical. Tests on a scratch corpus.

## Approval log

- 2026-12-07T12:15:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
