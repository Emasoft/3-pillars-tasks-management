---
trdd-id: 4JWNJQEE
title: Give PRRD rules a metadata block and support it in prrdgrep
column: design
status: tasked
created: 2026-11-18T01:05:25+0100
updated: 2026-11-18T01:50:12+0100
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
blocked-by: []
blocker-probe: sh -c 'f=$(find "$(git rev-parse --show-toplevel)/design" -type f -name "*-N1WOZXB3-*.md"); grep -c "^DECISIONS 1 AND 2 ANSWERED" "$f"'
blocker-holds-if: not-match:^[1-9]
pre-block-column: 
derived: true
derived-kind: npt
---

# Give PRRD rules a metadata block and support it in prrdgrep

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 3 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

Nothing is built yet. UNBLOCKED on 2026-11-18: the USER decided the rule id format and the datetime (quoted below under "Decided by the USER, and what still waits", and in the STATE block of TRDD-N1WOZXB3). NEXT ACTION: write the design of the metadata block in this card (the grammar of the block, then the parser, lint, validate, show, the edit guard and the command that sets one key), then build it.

## Task

Give the PRRD grammar a metadata block after a rule, written between braces, and support it in `prrdgrep`.

USER order (2026-11-18, quoted whole in TRDD-N1WOZXB3): "add an additional metadata after the rule (between {}), to indicate if already converted or not. For example: `GOLD-34. all the toolbar buttons must be green. {implemented:false, datetime:M99D99Y9999H99M99S99-99GWT}`", and "you can add other metadata is you need to. like: converted-to-trdd:false,need-specs:true,specs-written:false,implemented:false, datetime:YYYY:MM:DD:HH:MM:SS-HHGWT}". An earlier order asks for two datetime stamps per rule, the first creation time and the last change time.

## Decided by the USER, and what still waits

1. Rule id format, DECIDED on 2026-11-18. The USER: "keep existing plus {}". The grammar this repository parses, `- **G34.1** — <rule text>` (declaration pattern in src/lib/pillar/kinds.ts), stays, and the metadata block in braces is appended to the rule.
2. Datetime, DECIDED on 2026-11-18. The USER: "created+updated in iso". The block holds two fields, `created` and `updated`, in ISO 8601 with the local offset (`2026-11-18T00:24:05+0100`), the form every other 3-pillars date uses.
3. The meaning of each key, as read by the session that wrote this card: `converted-to-trdd` records that a TRDD card was minted from the rule, `need-specs` and `specs-written` track the specification of the rule, `implemented` means the work of the rule is done.

## Scope

- The key set is open; the first keys are `converted-to-trdd`, `need-specs`, `specs-written`, `implemented` and the datetime.
- A change inside the block does not bump the version of the rule.
- The parser, lint, validate, show and the edit guard of `prrdgrep` read and keep the block. A rule without a block stays valid.
- A project without a PRRD gets one from `prrdgrep init --scope project`. This repository has no `design/requirements/` folder today.
- TRDD-QC1CPVQ5 (a report that `prrdgrep` appended a new rule into the last rule) is related and is not part of this card.
- Source of the lines above: "the key set is open" follows the USER's "you can add other metadata is you need to". That unknown keys are kept, and that a change inside the block does not bump the version of the rule, are the reading of the session that wrote this card, not the USER's words; both are put to the USER with the question of which change moves `updated`.

## Acceptance

- [x] Decisions 1 and 2 are recorded in TRDD-N1WOZXB3 in the USER's words.
- [ ] A rule with a block parses, lints and validates; a rule without one still does.
- [ ] A command sets one key of the block of one rule and leaves the rule text and its version unchanged.
- [ ] The tests of the grammar pass, run as single files.
- [ ] Type-check and lint of this repository report no new finding.

## Approval log

- 2026-11-18T01:05:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:05:29+0100 — column → blocked. waits for the USER's decisions 1 and 2 of TRDD-N1WOZXB3
- 2026-11-18T01:14:13+0100 — column → design. the USER answered decisions 1 and 2 of TRDD-N1WOZXB3 on 2026-11-18 Cleared blocked-by (--clear-blocker override).
