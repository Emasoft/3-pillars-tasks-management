---
trdd-id: FQ8T7LC4
title: decide whether lint compares an approval judge with the approval floor, measure the corpus first
column: complete
status: archived
created: 2026-12-20T14:40:14+0100
updated: 2026-12-20T15:29:21+0100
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

## Notes

- 2026-12-20 scope and wording corrections, after review. (1) Scope: the claim 'no rule compares an approval judge with the floor' is narrowed to what was searched: tldr references AUTHORITY_RANK over src finds reads only in trdd-doctor.ts (1670, 1671, 1732, 1739, 78), trdd-candidate.ts (509, 512: the floor must be a known governance title), trdd-create.ts (254 to 265) and trdd-edit-guard.ts (328 to 333): the last two compare mandated-by with the floor when mandate is true. None reads approval-judge. TIER_TO_REQUIREMENT is read in trdd-doctor.ts 1147 and trdd-store.ts 1136 (legacy migration). NOT searched: the identity grammar and approver checks of the move and promote verbs in trdd-store.ts, which may judge an approver (not the stored judge). (2) The lint rule block 1650 to 1782 of trdd-doctor.ts was read with tldr body in two ranges, the printed lines were cut at 210 characters for the two long messages, so the messages were not read to their end; the conditions were. (3) Tier 0: the scratch card LEG00001 (tier 0, approved, a judge, no token) was run and APPROVAL-NO-TOKEN did not fire for it (×2 listed only tiers 1 and 3), so tier 0 was probed once, not 'unprobed'. Owed on this card: the count of corpus cards whose judge ranks below the floor, the move and promote approver checks, then the decision.
- 2026-12-20 count and decision. Count: tldr search --regex over the 724 markdown files under design/ (-k 1000), pattern '^min-approval-requirement: (user|manager|chief-of-staff|orchestrator)' returned 0 results, and '^approval-tier:' returned 0. So no card of this corpus has a floor above none, and none has a judge ranking below its floor; the owed count is 0. (A pattern search with trddgrep for the same text returned one hit, GJDICB30, because its notes quote the field; it is prose, not a header.) Decision, main agent: accept as design, add no warning rule now. Reasons: the record is self-attested (this plugin mints no tokens), so a rank comparison would catch an honest mistake only; the corpus has nothing to flag today; APPROVAL-NO-TOKEN already warns on a missing token above floor none. The lint rules are described only in trdd-doctor.ts messages, not in the help, so there is no help line to amend. Not searched: the approver checks of the move and promote verbs in trdd-store.ts. A rule can be added later as a new card if a card ever carries a floor above none.

## Done when

- [x] the owed count is taken and the decision is recorded on this card (box written by the main agent at closing)

## Approval log

- 2026-12-20T14:40:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T14:40:15+0100 — column → todo by main-agent@3-pillars-tasks-management. lint gap to decide.
- 2026-12-20T15:29:21+0100 — COMPLETE by main-agent@3-pillars-tasks-management. count taken (0), decision recorded: accept as design; box written by the main agent.
