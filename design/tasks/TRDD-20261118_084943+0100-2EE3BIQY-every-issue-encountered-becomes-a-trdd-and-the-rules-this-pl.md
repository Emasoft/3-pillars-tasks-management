---
trdd-id: 2EE3BIQY
title: Every issue encountered becomes a TRDD and the rules this plugin ships say so
column: design
status: tasked
created: 2026-11-18T08:49:43+0100
updated: 2026-11-18T08:52:34+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:43+0100
---

# Every issue encountered becomes a TRDD and the rules this plugin ships say so

## Task

USER order (2026-11-18, verbatim): "all issues you encounter must be converted into TRDDs to be solved. do you understand this fundamental rule of the 3-pillars tasks management system?" and, in the next message: "write that rule into the dna of this plugin".

Write the rule into the rules this plugin ships and installs into every session (`rules/trdd-design-tasks.md`, `rules/universal-kanban.md`, their references), so that every agent that works under the 3-pillars system turns each issue it meets into a TRDD card, in the turn it meets it.

## Why this card exists

On 2026-11-18 the main session met about seventeen issues while it built step 2 of TRDD-N1WOZXB3 and recorded them as lines inside the card in work, or only in the conversation. None had a card, so none was on the board and none could be pulled and solved. The cards minted with this one are those issues.

## Open design points (answered before any rule file is written)

1. What counts as an issue: a defect, a failed or flaky check, a tool that misbehaves, a rule that was broken, a risk that was accepted, an open question, a finding of a review.
2. An issue fixed on the spot: does it still get a card (closed with the fix commit), or is the commit enough.
3. An issue owned by another project: a card here that holds the evidence and the report to the owner, or a card in the owner's corpus.
4. The sentence of the shipped TRDD rule that exempts "trivial same-session tasks": how it reads beside the new rule.
5. Where the rule goes so that it cannot be missed: the normative core of the TRDD rule, the card discipline of the kanban rule, or both; and whether the tools can help (a lint finding cannot see an issue that was never written down).
6. The shipped rule files are compared by the installer with known bodies (`rules/known-janitor-bodies.json`) and are covered by tests: what a changed body means for an installed copy.
7. The column and the scope of an issue card. On 2026-11-18 the main session minted eleven issue cards straight into `todo` (so that they can be pulled), although the shipped rule says a new card starts in `backburner`; and it wrote four cards about events of one machine and one session (TRDD-OBG5M6I8, TRDD-579VP8ZQ, TRDD-1OTE1F6C, TRDD-T8J0OPV3) into the PROJECT corpus, where the scope rule would route them to LOCAL. Both are open to the USER and are corrected card by card once this point is answered.

## Acceptance

- [ ] The open design points are answered in this card.
- [ ] The rule is in the shipped rules, in the USER's sense, and quotes the USER's words where the rule file keeps a record of its origin.
- [ ] The installer puts the changed rule into a session, and its tests pass, run as single files.
- [ ] The README says it in one place.

## Approval log

- 2026-11-18T08:49:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
