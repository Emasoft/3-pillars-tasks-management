---
trdd-id: 4JWNJQEE
title: Give PRRD rules a metadata block and support it in prrdgrep
column: blocked
status: tasked
created: 2026-11-18T01:05:25+0100
updated: 2026-11-18T01:06:56+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T01:05:25+0100
parent-trdd: N1WOZXB3
blocked-by: ["decision:decisions 1 and 2 of TRDD-N1WOZXB3 — the rule id format and the datetime of the metadata block"]
blocker-probe: sh -c 'f=$(find "$(git rev-parse --show-toplevel)/design" -type f -name "*-N1WOZXB3-*.md"); grep -c "^DECISIONS 1 AND 2 ANSWERED" "$f"'
blocker-holds-if: not-match:^[1-9]
pre-block-column: design
derived: true
derived-kind: npt
---

# Give PRRD rules a metadata block and support it in prrdgrep

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 3 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

Nothing is built yet. BLOCKED on decisions 1 and 2 of TRDD-N1WOZXB3 (the rule id format and the datetime of the metadata block), which only the USER can take. The block is released when a line that starts "DECISIONS 1 AND 2 ANSWERED" is written in the STATE block of TRDD-N1WOZXB3.

## Task

Give the PRRD grammar a metadata block after a rule, written between braces, and support it in `prrdgrep`.

USER order (2026-11-18, quoted whole in TRDD-N1WOZXB3): "add an additional metadata after the rule (between {}), to indicate if already converted or not. For example: `GOLD-34. all the toolbar buttons must be green. {implemented:false, datetime:M99D99Y9999H99M99S99-99GWT}`", and "you can add other metadata is you need to. like: converted-to-trdd:false,need-specs:true,specs-written:false,implemented:false, datetime:YYYY:MM:DD:HH:MM:SS-HHGWT}". An earlier order asks for two datetime stamps per rule, the first creation time and the last change time.

## What waits for the USER

1. Rule id format: the order shows `GOLD-34.`; the grammar this repository parses is `- **G34.1** — <rule text>` (declaration pattern in src/lib/pillar/kinds.ts). Proposed, not taken: keep the grammar and append the block.
2. Datetime: one `datetime` field in one of the two patterns the USER wrote, or two fields `created` and `updated` in ISO 8601 with the local offset. Proposed, not taken: the two fields.
3. The meaning of each key, as read by the session that wrote this card: `converted-to-trdd` records that a TRDD card was minted from the rule, `need-specs` and `specs-written` track the specification of the rule, `implemented` means the work of the rule is done.

## Scope once unblocked

- The key set is open; the first keys are `converted-to-trdd`, `need-specs`, `specs-written`, `implemented` and the datetime.
- A change inside the block does not bump the version of the rule.
- The parser, lint, validate, show and the edit guard of `prrdgrep` read and keep the block. A rule without a block stays valid.
- A project without a PRRD gets one from `prrdgrep init --scope project`. This repository has no `design/requirements/` folder today.
- TRDD-QC1CPVQ5 (a report that `prrdgrep` appended a new rule into the last rule) is related and is not part of this card.

## Acceptance

- [ ] Decisions 1 and 2 are recorded in TRDD-N1WOZXB3 in the USER's words.
- [ ] A rule with a block parses, lints and validates; a rule without one still does.
- [ ] A command sets one key of the block of one rule and leaves the rule text and its version unchanged.
- [ ] The tests of the grammar pass, run as single files.
- [ ] Type-check and lint of this repository report no new finding.

## Approval log

- 2026-11-18T01:05:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:05:29+0100 — column → blocked. waits for the USER's decisions 1 and 2 of TRDD-N1WOZXB3
