---
trdd-id: B87C07JF
title: Track the lifecycle of each PRRD rule in its metadata block
column: design
status: tasked
created: 2026-11-18T01:05:26+0100
updated: 2026-12-04T09:45:06+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T01:05:26+0100
parent-trdd: N1WOZXB3
blocked-by: []
pre-block-column: 
derived: true
derived-kind: npt
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null); f=$(find "$root/design" -type f -name "*-4JWNJQEE-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "^column:" "$f"; fi'
blocker-holds-if: not-match:^column:\s*(complete|completed|published|live|superseded)$
---

# Track the lifecycle of each PRRD rule in its metadata block

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 5 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

Nothing is built yet. It waits for step 3 (the metadata block of a rule).

## Task

Keep the metadata block of each PRRD rule current as the rule moves through its life, so the USER can see which requirements were converted to TRDD cards.

USER order (2026-11-18, quoted whole in TRDD-N1WOZXB3): "also to track whose requirements have been converted to TRDD cards, add an additional metadata after the rule (between {}), to indicate if already converted or not."

## Scope

- `converted-to-trdd` is set to true when a TRDD card is minted from a rule, and the card cites the rule in `relevant-rules:`.
- `need-specs` and `specs-written` track the specification of the rule.
- `implemented` is set to true when every card that cites the rule is complete.
- The meaning of each key is the reading of the session that wrote this card and waits for the USER (decision 2 of TRDD-N1WOZXB3).

## Design questions (answered before any file is written)

1. Which event sets each key: a verb of `trddgrep` (new, move), a check that runs on demand, or both.
2. How a rule is found from a card: `relevant-rules:` holds bare numbers.
3. What is shown to the USER: the rules not yet converted, and the rules converted and not implemented.

## Acceptance

- [ ] The design questions are answered in this card.
- [ ] Minting a card that cites a rule sets `converted-to-trdd` of that rule.
- [ ] Completing the last open card of a rule sets `implemented` of that rule.
- [ ] A command lists the rules by the state of their keys.
- [ ] A change of a key does not bump the version of the rule.
- [ ] The tests pass, run as single files; type-check and lint report no new finding.

## Approval log

- 2026-11-18T01:05:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:05:31+0100 — column → blocked. waits for step 3, the metadata block (TRDD-4JWNJQEE)
- 2026-12-04T09:45:06+0100 — column → design by main-agent@3-pillars-tasks-management. blocker TRDD-4JWNJQEE is complete; restored to pre-block-column Cleared blocked-by (all blockers terminal).
