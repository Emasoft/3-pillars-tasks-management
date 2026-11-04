---
trdd-id: BL10B7PS
title: rule and code disagree on Approval log appends to archived cards
column: backburner
status: tasked
created: 2026-11-04T12:35:21+0100
updated: 2026-11-04T12:35:21+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T12:35:21+0100
parent-trdd: 53GAE0MO
---

# rule and code disagree on Approval log appends to archived cards

rules/trdd-design-tasks.md rule 12 says `## Approval log` is append-only and EXEMPT from the terminal freeze, while the same rule freezes the body of any card in design/archived/. src/lib/trdd-store.ts:1733-1736 (appendTrddSection, comment G2 (D8)) refuses every append to an archived card, Approval log included (archivedWriteRefusal, status 409). No USER ruling was found either way; this card does not presume which side is wrong. Found in the TRDD-DZRRWNRH follow-up (F2), 2026-11-04.

## Approval log

- 2026-11-04T12:35:21+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
