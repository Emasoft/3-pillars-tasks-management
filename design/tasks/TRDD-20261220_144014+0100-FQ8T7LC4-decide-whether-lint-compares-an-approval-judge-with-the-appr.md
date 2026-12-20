---
trdd-id: FQ8T7LC4
title: decide whether lint compares an approval judge with the approval floor, measure the corpus first
column: todo
status: tasked
created: 2026-12-20T14:40:14+0100
updated: 2026-12-20T14:40:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-20T14:40:14+0100
---

# decide whether lint compares an approval judge with the approval floor, measure the corpus first

Corrects the archived TRDD-XEVS4FAH, whose note called its observation a misreading; the observation was accurate. Read in full (trdd-doctor.ts around 1683 to 1785): no rule compares the rank of an approval-judge with min-approval-requirement. MANDATE-FORGED compares mandated-by with the floor only when mandate is true. APPROVAL-NO-TOKEN warns on a missing token when the floor is above none, the column is not terminal and the card is not archived, and says nothing about the judge. APPROVAL-INCONSISTENT covers approved rejected only. So a card at floor user approved by main-agent@proj passes lint apart from the token warning (scratch legacy cards: tiers 1 and 3 fired the token warning, tier 0 did not, consistent with the floor rule but not separately probed with a token-less tier-0 card). The record is self-attested by design (this plugin mints no tokens), so a rank comparison would only catch an honest mistake, not a forgery. Owed: count the cards of this corpus whose judge ranks below their floor, then decide: accept as design and say so in the lint help, or add a warning rule.

## Approval log

- 2026-12-20T14:40:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T14:40:15+0100 — column → todo by main-agent@3-pillars-tasks-management. lint gap to decide.
