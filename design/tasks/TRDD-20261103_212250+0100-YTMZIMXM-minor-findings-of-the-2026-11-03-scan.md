---
trdd-id: YTMZIMXM
title: minor findings of the 2026-11-03 scan
column: todo
status: tasked
created: 2026-11-03T21:22:50+0100
updated: 2026-11-04T05:17:44+0100
current-owner: user
created-by: user
task-type: audit
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:22:50+0100
---

# minor findings of the 2026-11-03 scan

Each box: fixed with a test, or closed with a reason.

## Done when

- [ ] isIsoDate in src/lib/trdd-edit-guard.ts accepts 2026-02-30
- [ ] unused parseDecisionBlocker import in trdd-edit-guard.ts
- [ ] edit-guard frontmatterEnd skips the status checks on a CRLF spec file
- [ ] edit-guard spec clash check compares path.resolve, not the realpath (lead)
- [ ] index-open finally db.close() can mask the first error
- [ ] records_fts is deleted from but never filled (vestigial)
- [ ] prrdgrep and specgrep top-level await exits 1, not the documented 2 (lead)
- [ ] freshness rename parse marks a non-existent path dirty (harmless)
- [ ] SignedLedger file-lock is process-local, so a concurrent server append can be lost (plausible, archive path)
- [ ] freshness race between ls-files and status stores a stale sha for one pass (minor)
- [ ] AID_AUTH empty is treated as unset (policy question)
- [ ] trdd-graph.ts:552 findOrderCycles skips eht, so a dependency ring of 3 or more cards through an eht edge goes unreported (the 2-card ring is caught at :405-407) (at 6288664)
- [ ] trdd-graph.ts:176,182 V1_DERIVED_SLUG_RE treats an all-hex v2 id cited by stem with an npt-/eht- slug as a v1 slug, so the citation does not resolve; a real v1 slug naming no card must still get DANGLING-V1-SLUG (at 6288664)
- [ ] trdd-doctor.ts:2344 fixCorpus writes with a plain writeFileSync, not a temp file plus rename (at 6288664)
- [ ] trdd-doctor.ts:466 the 1200-character STATE window runs past the end of a short STATE block into later sections (at 6288664)
- [ ] json-io.ts:307 keepBackup stamps stop at the minute while the comment at :309 says second-precision; with more than 10 backups in a minute pruning can drop a newer one (reachable via updateJson from pillar/registry.ts:86) (at 7c89f1f)
- [ ] plausible: index-verify.ts:264-279 recordDamageIfNew read-then-append race, and index-db.ts:664-679 recordHeal unlocked read-modify-write with a fixed .tmp name (at 6288664)
- [ ] plausible: trdd-doctor.ts:1999-2006 fixCorpus can re-create a card moved between its read and its write at :2344 (at 6288664)
- [x] <verb> --help and -h on the strict verbs print that verb usage and exit 0 instead of exit 2, and the KNOWN_FLAGS comments on --help and -h in trddgrep.mjs are corrected (stale after 1015439)
- [x] trddgrep search under --porcelain prints the prose miss line (with colour codes) and the phrase hint on stdout; a porcelain miss should print nothing (from TRDD-D70AP7A0, review of 1f0eb6f)
- [x] trddgrep help does not say that a search word beginning with -- is refused; name the regex workaround [-]-no-bump (from TRDD-D70AP7A0, review of 1f0eb6f)
f0c1b87 (2026-11-04): strict-verb --help/-h print the verb usage and exit 0 before the corpus check and any write (worker read; no-corpus and no-write tested), keyed on argv[1] only (a verb's own switch, not a global flag, before --help, as in edit --no-bump --help, still exits 2); the usage map feeds the help of every strict verb and the refusal of each except new, whose own stray-token refusal does not print the map line; a --porcelain search miss prints nothing, exit 1; help names the -- refusal and trddgrep "[-]-no-bump". Before: exit 2 on 13 of 14 strict-verb spellings, and archive -h looked up a card named -h. One test per box in tests/positional-args.test.mjs, mutation-proven (worker-reported); 239/239 tests, typecheck 27 baseline (orchestrator run).
7fe1b42 (2026-11-04, from the f0c1b87 review, each lead measured first): fix and index-verify answer --help/-h with their usage, exit 0, and write nothing (fix -h used to look up a card named -h); the box-46 help sentence was false for the global flags (--porcelain, --limit and the others act as flags), so it now names both arms and its test asserts the behaviour; new's usage line gains --column (new honours it; the main help was already right). 241/241 tests, typecheck 27 baseline (orchestrator run; worker run after a comment-only rewording).
- [ ] read verbs (show, why, unblocks, next, roots, board, lint) given -h or --help do not print their usage (lead, unmeasured; show, why and unblocks may look up a card named -h) (from the 7fe1b42 review)
- [ ] prrdgrep and specgrep verbs (edit on both; add and init on prrdgrep) given --help or -h do not print their usage (lead, unmeasured; from the f0c1b87 review)
- [ ] a switch before --help on a mutating verb (edit --no-bump --help, set --no-bump --help) exits 2, while move --porcelain --help prints usage; nothing writes (lead L3 of the f0c1b87 review, measured for 7fe1b42)
- [ ] a trddgrep search silently drops the global --path and --min-severity flags (exit 1, no matches) instead of refusing them (found while measuring lead L2 for 7fe1b42, only with a word that matches nothing, so re-measure as probe --path x against probe)
- [ ] the search refusal says "unknown option --strict" for a flag another verb owns; it should say the flag is not valid on a search (found while measuring lead L2 for 7fe1b42)
- [ ] other prose lines land on stdout under --porcelain (next, why, help --porcelain) (lead, unmeasured; from the f0c1b87 review)
- [ ] no test ties the usage-map lines or the main help banner to the switches each parser accepts, so any of the three copies can drift (the map's new line had drifted: lead L4 of the f0c1b87 review, measured for 7fe1b42) (lead: no test found that ties them to the parsers; the help tests read (positional-args) compare help with refusal or pin banner wording; prrd-init, set-title-rename and prrd-add-edit not read) (from the 7fe1b42 review)
- [ ] measure that a bad regex under --porcelain exits 2 with a message on stderr, so it stays distinguishable from a silent porcelain miss (exit 1, no output) (from the f0c1b87 review)
- [ ] fix --path on a card that cannot be parsed prints "no TRDD at path" instead of naming the parse error (pre-existing; from the d24bb49 review)
- [ ] trddgrep help --design-body is refused with "no meaning on help" instead of printing the help (pre-existing; from the d24bb49 review)

## Approval log

- 2026-11-03T21:22:50+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-03 CORRECTION — this card was filed by the plugin session under the USER order of 2026-11-03 quoted on TRDD-49Y8BPHD; the MANDATE line above was generated by new --author user and is not a separate USER act.

## Provenance

- File:line citations are at commit 215246d of this repository; they drift as the code changes.
