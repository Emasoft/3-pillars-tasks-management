---
trdd-id: 4JWNJQEE
title: Give PRRD rules a metadata block and support it in prrdgrep
column: dev
status: tasked
created: 2026-11-18T01:05:25+0100
updated: 2026-11-18T02:25:38+0100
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

IN BUILD since 2026-11-18, in four increments: A, the parser, lint and the edit guard (dispatched to a worker); B, the store record and `show`; C, the `set` verb; D, the rule texts and `add`. The first-action test is done; its result is the last line of the section "Design (2026-11-18)". UNBLOCKED on 2026-11-18: the USER decided the rule id format and the datetime (quoted below under "Decided by the USER, and what still waits", and in the STATE block of TRDD-N1WOZXB3). The design is in the section "Design (2026-11-18)" at the end of this card. NEXT ACTION: read the report of increment A, check it against this design, commit source, test file and dist/ together, then dispatch increment B. Three points of the design wait for the USER (D1, D2, D5 below); each has a default that the build follows until the USER answers, and the default of D2 loosens nothing. HARD GATE of the build: the first-action test is run and its result read before `ruleTextOf` or the gate is touched.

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

## Design (2026-11-18)

* Source: a read-only design study of 2026-11-18 (a worker read the source lines it cites; nothing was built or run; its report stays on the authoring machine). File paths below are under src/lib/pillar/ unless they say otherwise. Line numbers are of commit 048a10a and are re-read at build time.
* Today: a rule is recognised by a prefix-only pattern (`PRRD_DECLARATION_RE`, kinds.ts:290), nothing after the id is parsed, and the record text is the whole line. The rule text is derived in one place, `ruleTextOf` (edit-guard.ts:205), and used only by the version clause (edit-guard.ts:259). INFERRED, not run: a rule line that ends with a block is accepted as plain text today, and an `edit` that changes only the block with the same version is refused by the version clause, because the block counts as rule text. The readers of a rule line are kinds.ts, store.ts, edit-guard.ts and cli.ts; index-build.ts:170 reads only the id and the line number (by the study's search of all of src/).
* GRAMMAR. The block is the last thing on the declaration line (the line that starts `- **G34.1**`), after at least one space, followed only by optional whitespace. BLOCK is `{` ENTRY, then zero or more times a comma, optional spaces and an ENTRY, then `}`. ENTRY is KEY `:` VALUE. KEY is `[a-z][a-z0-9-]*`. VALUE is one or more characters that are not whitespace, comma or brace, so a colon and a plus sign are allowed inside a value and an ISO date fits; an entry is split at its FIRST colon. Written form: entries joined by a comma and one space, in their original order; unknown keys are kept as they are.
* GRAMMAR, the edge cases. A trailing brace group that does not have this exact shape stays rule text; the parser never guesses. `{}` and a value with a space are not a block. A well-formed group is a block by definition, so a rule text must not end with one. Lint reports "malformed metadata block" for a trailing group that holds a `key:` pair and still fails the grammar (for example a space after the colon, or a trailing comma). The known keys `converted-to-trdd`, `need-specs`, `specs-written` and `implemented` take only `true` or `false`. `created` and `updated` take `YYYY-MM-DDTHH:MM:SS+HHMM` and a real calendar date. A duplicate key is a lint finding; the parser keeps the first. A rule that spans several lines carries its block on its first line.
* CODE SITES. (1) kinds.ts: the tail pattern and the known keys, and an optional hook of the per-line record source that returns the block of a line. (2) A new pure module prrd-meta.ts: split a line into body and entries, list the violations of a block, set one key, strip the block. (3) store.ts: the record gets an optional `meta` field, filled at both yield sites; `text` stays the whole line. (4) edit-guard.ts `ruleTextOf`: cut a well-formed block and the whitespace before it, so that a block-only change, and adding or removing a block, is not a text change. (5) edit-guard.ts, the PRRD branch of the gate: report the violations of the block of each changed line, judged on the new line only. (6) edit-guard.ts `lintPillarLines`: the same checks for every declaration line, which gives `lint` and `validate`. (7) cli.ts `printRecord`: after the line, one `key: value` row per entry. `--porcelain` is left unchanged. (8) cli.ts: the new verb, its arity, its help, and the refusal on specgrep. (9) The rule texts rules/prrd-design-rules.md and rules/references/prrd-design-rules-full.md document the block.
* THE COMMAND: `prrdgrep set <id> <key> <value> [--no-bump] [--user]`, PRRD only, shaped like `trddgrep set`. It finds the record, computes the new line, and writes it through the same lock, the same compare-before-write and the same gate as `edit`, with the whole old line as the expected text. The rule text and its id are untouched, so the version does not change. It creates the block when the rule has none. `--no-bump` is a new switch of cli.ts and is refused on every other verb. The ISO time comes from one shared helper (the private `isoLocalNow` of prrd-init.ts is exported or moved to a small module; no third copy, and the TRDD store is not imported into prrdgrep). The date shape reuses `ISO_OFFSET_RE` of trdd-candidate.ts, exported.
* DECISIONS, each a default of this session that the USER may change. D1, WAITS FOR THE USER, which change moves `updated`: default, `set` moves `updated` on any change of the block unless `--no-bump` is given or the key is `updated` itself; `edit` never moves it by itself. D2, WAITS FOR THE USER, a golden rule: today the golden clause (edit-guard.ts:220-226) fires on any changed golden line, so an agent could not flip `implemented` or `converted-to-trdd` on a golden rule without `--user`. Default until the USER answers: NOTHING is loosened; any change of a golden line, its block included, needs `--user`, exactly as today, and `set` on a golden rule without `--user` is refused. The question put to the USER: may an agent change the block alone of a golden rule (for example flip `converted-to-trdd`) without `--user`. The reading of this session, not the USER's words: the tracking the USER ordered needs it, because the converter and the lifecycle tracking of TRDD-N1WOZXB3 write these keys on golden rules. D3: `--porcelain` unchanged. D4: `set` never invents `created`, and `created` is not changed once present. D5, WAITS FOR THE USER, `prrdgrep add`: default, a new rule gets `{created:T, updated:T}`; this changes the expected bytes of the `add` tests in tests/prrd-add-edit.test.mjs (up to 10 of its 15 tests, the ones named `add`, by the study's count of names; how many of them assert bytes that a stamped block changes was not counted). D6: the block sits on the declaration line only. D7: no command removes a key now. D8: dates are checked for shape and for a real calendar date.
* BUILD ORDER. First action: one test that spawns the built CLI and shows what `edit` does today with a block-only change at the same version; if it is not refused, sites (4) and (5) shrink and the rest stands. Then the grammar module with its tests, then the gate and lint, then `show`, then `set`. Tests: a new file tests/prrd-meta-block.test.mjs (the harness of tests/prrd-add-edit.test.mjs copied), plus cases in tests/prrd-add-edit.test.mjs, tests/prrdgrep-golden-guard.test.mjs and tests/positional-args.test.mjs. The tests spawn dist/prrdgrep.mjs, so `scripts/build.mjs` runs before a test file is run alone, and dist/ (tracked; three bundles, all expected to change) is committed with the source. Type-check: `npm run typecheck` against its baseline of 27 known entries. The repository has no lint script and no linter configuration, so the acceptance line "lint ... report no new finding" can only mean the type-check.
* TEST CASES to cover: a rule with a block and a rule without one both lint clean; `show` prints the entries; `edit` of a block value alone at the same version lands; `edit` of text and block at the same version is still refused; `edit` that adds a block to a rule lands; `edit` that writes a malformed tail is refused and the file stays byte-identical; lint reports a duplicate key, a bad date, a bad boolean; an unknown key survives a `set` of another key; `set` changes only the block (id, version and text byte-identical); `set` creates a block, and a second `set` of the same key replaces it; `set` moves `updated` and `--no-bump` does not; `set` on a golden rule per D2; unknown id, bad key, bad value, extra token and specgrep are refused; a rule text that ends with `{x}` is neither a block nor a finding; a CRLF line keeps its ending; `add` per D5.
* RISKS named by the study: nothing was built or run; the malformed-tail lint can misfire on prose that ends with `{k: v}`; a second parser of the block must not appear in the mod of step 1 or in the converter (they call `prrdgrep`); a fifth `--porcelain` field would also change specgrep output.
* READ BY THE MAIN SESSION on 2026-11-18 (edit-guard.ts lines 200 to 300; src/ is unchanged since commit 048a10a): the golden clause adds a violation for every targeted line whose old or new id is golden when `--user` is absent, whatever part of the line changed. The version clause adds a violation when number and version are equal and `ruleTextOf` differs between the old and the new line, and `ruleTextOf` is the line minus the declaration prefix, so a trailing block is part of it. Both premises of this design hold in the source as read. Neither was run; the first-action test runs them.
* FIRST-ACTION TEST, RUN by the main session on 2026-11-18 on the built dist/prrdgrep.mjs (a scratch probe on a throwaway PRRD under a throwaway HOME; the probe and its output stay on the authoring machine). MEASURED: rules that end with a block lint and validate clean ("3 record(s) — clean"), and `show` prints the line whole. A silver `edit` that changes only a block value at the same version exits 2 with "rule S2.1's TEXT changed but its version did not"; an `edit` that adds a block to a rule exits 2 the same way; the same change with the version bumped lands. A golden block-only `edit` without `--user` exits 2 with the golden refusal and the version refusal, and with `--user` exits 2 with the version refusal alone. Both premises of this design are now measured, so code sites (4) and (5) stay as designed. The golden refusal ends: "Re-run with --user if you ARE the user at the keyboard; an agent files a proposal instead."
