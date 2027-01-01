---
trdd-id: YTMZIMXM
title: minor findings of the 2026-11-03 scan
column: complete
status: archived
created: 2026-11-03T21:22:50+0100
updated: 2026-12-27T01:50:58+0100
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
implementation-commits: [f0c1b87, 7fe1b42, d5c78d7, 33b797a, 0763ac1, b52ec0f, 946520a, f39a09a]
---

# minor findings of the 2026-11-03 scan

Each box: fixed with a test, or closed with a reason.

## Done when

- [x] isIsoDate in src/lib/trdd-edit-guard.ts accepts 2026-02-30
- [x] unused parseDecisionBlocker import in trdd-edit-guard.ts
- [x] edit-guard frontmatterEnd skips the status checks on a CRLF spec file
- [x] edit-guard spec clash check compares path.resolve, not the realpath (lead)
- [x] index-open finally db.close() can mask the first error
- [x] records_fts is deleted from but never filled (vestigial)
- [x] prrdgrep and specgrep top-level await exits 1, not the documented 2 (lead)
- [x] freshness rename parse marks a non-existent path dirty (harmless)
- [x] SignedLedger file-lock is process-local, so a concurrent server append can be lost (plausible, archive path)
- [x] freshness race between ls-files and status stores a stale sha for one pass (minor)
- [x] AID_AUTH empty is treated as unset (policy question)
- [x] trdd-graph.ts:552 findOrderCycles skips eht, so a dependency ring of 3 or more cards through an eht edge goes unreported (the 2-card ring is caught at :405-407) (at 6288664)
- [x] trdd-graph.ts:176,182 V1_DERIVED_SLUG_RE treats an all-hex v2 id cited by stem with an npt-/eht- slug as a v1 slug, so the citation does not resolve; a real v1 slug naming no card must still get DANGLING-V1-SLUG (at 6288664)
- [x] trdd-doctor.ts:2344 fixCorpus writes with a plain writeFileSync, not a temp file plus rename (at 6288664)
- [x] trdd-doctor.ts:466 the 1200-character STATE window runs past the end of a short STATE block into later sections (at 6288664)
- [x] json-io.ts:307 keepBackup stamps stop at the minute while the comment at :309 says second-precision; with more than 10 backups in a minute pruning can drop a newer one (reachable via updateJson from pillar/registry.ts:86) (at 7c89f1f)
- [x] plausible: index-verify.ts:264-279 recordDamageIfNew read-then-append race, and index-db.ts:664-679 recordHeal unlocked read-modify-write with a fixed .tmp name (at 6288664)
- [x] plausible: trdd-doctor.ts:1999-2006 fixCorpus can re-create a card moved between its read and its write at :2344 (at 6288664)
- [x] <verb> --help and -h on the strict verbs print that verb usage and exit 0 instead of exit 2, and the KNOWN_FLAGS comments on --help and -h in trddgrep.mjs are corrected (stale after 1015439)
- [x] trddgrep search under --porcelain prints the prose miss line (with colour codes) and the phrase hint on stdout; a porcelain miss should print nothing (from TRDD-D70AP7A0, review of 1f0eb6f)
- [x] trddgrep help does not say that a search word beginning with -- is refused; name the regex workaround [-]-no-bump (from TRDD-D70AP7A0, review of 1f0eb6f)
f0c1b87 (2026-11-04): strict-verb --help/-h print the verb usage and exit 0 before the corpus check and any write (worker read; no-corpus and no-write tested), keyed on argv[1] only (a verb's own switch, not a global flag, before --help, as in edit --no-bump --help, still exits 2); the usage map feeds the help of every strict verb and the refusal of each except new, whose own stray-token refusal does not print the map line; a --porcelain search miss prints nothing, exit 1; help names the -- refusal and trddgrep "[-]-no-bump". Before: exit 2 on 13 of 14 strict-verb spellings, and archive -h looked up a card named -h. One test per box in tests/positional-args.test.mjs, mutation-proven (worker-reported); 239/239 tests, typecheck 27 baseline (orchestrator run).
7fe1b42 (2026-11-04, from the f0c1b87 review, each lead measured first): fix and index-verify answer --help/-h with their usage, exit 0, and write nothing (fix -h used to look up a card named -h); the box-46 help sentence was false for the global flags (--porcelain, --limit and the others act as flags), so it now names both arms and its test asserts the behaviour; new's usage line gains --column (new honours it; the main help was already right). 241/241 tests, typecheck 27 baseline (orchestrator run; worker run after a comment-only rewording).
- [x] read verbs (show, why, unblocks, next, roots, board, lint) given -h or --help do not print their usage (lead, unmeasured; show, why and unblocks may look up a card named -h) (from the 7fe1b42 review)
- [x] prrdgrep and specgrep verbs (edit on both; add and init on prrdgrep) given --help or -h do not print their usage (lead, unmeasured; from the f0c1b87 review)
- [x] a switch before --help on a mutating verb (edit --no-bump --help, set --no-bump --help) exits 2, while move --porcelain --help prints usage; nothing writes (lead L3 of the f0c1b87 review, measured for 7fe1b42)
- [x] a trddgrep search silently drops the global --path and --min-severity flags (exit 1, no matches) instead of refusing them (found while measuring lead L2 for 7fe1b42, only with a word that matches nothing, so re-measure as probe --path x against probe)
- [x] the search refusal says "unknown option --strict" for a flag another verb owns; it should say the flag is not valid on a search (found while measuring lead L2 for 7fe1b42)
- [x] other prose lines land on stdout under --porcelain (next, why, help --porcelain) (lead, unmeasured; from the f0c1b87 review) Measured 2026-11-04 on the real corpus: board, with or without --column, takes --porcelain and prints its human board with colour codes, exit 0; the help scopes --porcelain to show and search (src/scripts/trddgrep.mjs:2036), so board should either refuse it, as it refuses the body-scope flags, or print TAB rows (lead).
- [x] no test ties the usage-map lines or the main help banner to the switches each parser accepts, so any of the three copies can drift (the map's new line had drifted: lead L4 of the f0c1b87 review, measured for 7fe1b42) (lead: no test found that ties them to the parsers; the help tests read (positional-args) compare help with refusal or pin banner wording; prrd-init, set-title-rename and prrd-add-edit not read) (from the 7fe1b42 review)
- [x] measure that a bad regex under --porcelain exits 2 with a message on stderr, so it stays distinguishable from a silent porcelain miss (exit 1, no output) (from the f0c1b87 review)
- [x] fix --path finds a card with broken or missing frontmatter, so the d24bb49 review's lead that it prints "no TRDD at path" is false for all four kinds measured 2026-11-04 on dist/ at 69df99d: strict YAML rejects it (`column: [oops`) or it has no closing fence, where it prints "nothing for `fix` to repair on <id> — run `trddgrep validate`", exit 0 (the "decide whether" box below); an empty file, or no trdd-id (the id is taken from the filename), where --dry-run reports WOULD REPAIR 1 file; an unreadable file is not measured
- [x] trddgrep help --design-body is refused (exit 2, "it has no meaning on `help`") instead of printing the help (pre-existing; found by the d24bb49 review, measured 2026-11-04 on dist/ at 69df99d)
- [x] trddgrep colours its output unconditionally: its palette C (src/scripts/trddgrep.mjs:57-64) ignores NO_COLOR and a non-TTY stdout, so its output carries ANSI escapes (measured 2026-11-04 on dist/ at 69df99d on fix, lint, board and show, with NO_COLOR=1 and stdout redirected to a file; every other verb printing through C by code reading); src/lib/pillar/cli.ts:258 already gates its palette on isTTY and NO_COLOR
- [x] decide whether fix --path should exit non-zero on a card lint flags as an UNPARSEABLE error: today it exits 0 with "nothing for `fix` to repair" (measured 2026-11-04 on dist/ at 69df99d), apparently because the card loader reads such frontmatter leniently while lint parses it strictly (cause by inference; parseTrddFile not read); board lists such a card under "NO COLUMN — INVISIBLE TO THE BOARD", so the lenient load may be deliberate
- [x] trddgrep help --json is refused (exit 2, "--json is the show <id> --json output; it has no meaning on help") instead of printing the help, as help --design-body was until f39a09a (found 2026-11-30 by the main agent while fixing box 59)

## Approval log

- 2026-11-03T21:22:50+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-03 CORRECTION — this card was filed by the plugin session under the USER order of 2026-11-03 quoted on TRDD-49Y8BPHD; the MANDATE line above was generated by new --author user and is not a separate USER act.
- 2026-11-19T22:26:46+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. boxes checked against the code by read-only workers verify-a and verify-b; NOT MET verdicts re-confirmed by a failing test first
- 2026-11-19T22:26:46+0100 — column → plan by main-agent@3-pillars-tasks-management. file sets split so parallel workers touch disjoint files
- 2026-11-19T22:26:46+0100 — column → dispatch by main-agent@3-pillars-tasks-management. brief docs_dev/briefs/common-worker-rules.md plus a per-card prompt
- 2026-11-19T22:26:46+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched to fast-worker on haiku at high effort in worktree w-YTMZIMXM (YTMZIMXM split into A and B)
- 2026-12-03T14:03:24+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. the card's dispatch to worker w-YTMZIMXM has no live work: no worktree exists and nothing has touched it
- 2026-12-27T01:50:58+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every lead fixed, gone, harmless or on a card of its own. Skipped plan, dispatch, dev, testing, ai_review (--allow-skip).

## Provenance

- File:line citations are at commit 215246d of this repository; they drift as the code changes.

## Notes

2026-11-20 (main session, review of the YTMZ-B patch, not committed yet): box 18 changes. fixCorpus now writes through atomicWriteSync(fs.realpathSync(card)). A card moved or turned into a dangling link between the read and the write makes realpathSync throw ENOENT, so the fix run stops at that card instead of re-creating it at the old path. Cards written before it stay fixed, because each write is atomic; later cards are not fixed in that run. No test covers it; box 18 stays open.
2026-11-20 CORRECTION of the box-18 line above (main session read the fixCorpus loop and its only product caller): the read step skips a card that vanished (ENOENT is caught and the loop continues), but the new fs.realpathSync at the write has no catch. A card moved between the read and the write therefore makes `trddgrep fix <id>` (the only product caller, which selects one card; src/scripts/trddgrep.mjs:778) exit with that error instead of re-creating the card at its old path. A card moved after the realpath and before the rename can still be re-created there, a narrower window. Box 18 stays open.
2026-11-20 (main session): boxes 1, 2, 12 and 13 ticked for d5c78d7, box 3 for 33b797a, boxes 5, 14, 15 and 16 for 0763ac1 (tests/ytmzimxm-b.test.mjs, 8/0 alone on the committed tree; check:dist and typecheck exit 0). The first box-18 note above says 'not committed yet'; the patch is now 0763ac1. Open: boxes 4, 6-11, 17, 18 and the later lead boxes. The card stays in dev.
2026-11-20 (main session, after the harness review of the ticks): the tests that pin the boxes ticked for d5c78d7 and 33b797a are in tests/ytmzimxm-a.test.mjs, whose own box numbers differ from this card: its 'box 1' (line 57, calendar dates) is box 1 here, its 'box 3' (lines 93 and 107, eht rings of three and two cards) is box 12, its 'box 4' (line 123, stem citations) is box 13; box 3 here is pinned by tests/prrd-letter-section.test.mjs:79 (CRLF spec twin). Box 2 (an unused import) has no test; typecheck and the grep of the import (0 hits) are its check. The fail-before count in 0763ac1 (7 fail, 1 control pass) was measured by the worker on an earlier version of tests/ytmzimxm-b.test.mjs; the final 8-test file was not re-measured against the old source.
2026-11-20 (main session): plan for box 18 (worker YTMZ-C, worktree w-YTMZIMXM-C). The only product caller, trddgrep fix <id> (src/scripts/trddgrep.mjs about line 778, one card), runs fixCorpus inside withTrddLock(designDir, id), the lock the store verbs hold, so a peer move cannot fall between fix's read and its write. The realpath at the write keeps no catch: under the lock a vanished card was removed by a writer that takes no lock. Test: hold the card lock, run fix, the card stays unchanged until the lock is released.
2026-11-20 main agent: box 18 ticked. b52ec0f runs the fix verb fixCorpus call inside withTrddLock(designDir, target.id), the key the move verbs take; fixCorpus reloads the corpus under the lock, so the read that picks the write path and the write are both locked. The target lookup and the before-lint stay outside and write nothing. tests/ytmzimxm-c.test.mjs fails on the old dist and passes now (main checkout 1/1; ytmzimxm-b 8/8). A writer that takes no lock is still not covered.
- 2026-11-30 (main agent): the TTY half of tests/trddgrep-no-color.test.mjs (946520a) has run only on macOS; it uses Python pty.spawn, and its Linux behaviour is unverified until the first CI run.
2026-12-03 (main agent): correction of the move reason of 1db8e3b, which said 'nothing has touched it'. That overstates the evidence: the card carries ticked boxes backed by landed commits (6288664, 7c89f1f) and a recorded dispatch to worker w-YTMZIMXM. The supported claim is only that no worker is live now: no worktree exists and nothing in this session is working the card.
2026-12-26, the 18 open boxes measured on today's tools (reports_dev/sonnet-worker, ytmzimxm-leads): 3 fixed, 2 gone, 5 harmless, 1 a wording, 7 real. The seven were tried again by the main agent in a scratch project; the worst is that prrdgrep add silver -h writes a rule named -h. They are being fixed together.
2026-12-27, closed. Fixed in 399e0fc4 and seen by the tests named there: help on every verb, the refusals of a search, --porcelain on three verbs, help beside an option, usage lines held against the parsers, the file name of the heal list. By the measurements of 2026-12-26 (reports_dev/sonnet-worker, ytmzimxm-leads): already fixed were the exit code of the two other tools, the bad regex and fix --path; the signed ledger and AID_AUTH have no code any more; harmless and left as they are: the path compare of the spec check, records_fts, the rename entry, the stale sha of one pass. What is left has cards: TRDD-XHYXGIJK (options dropped by other verbs) and TRDD-PNZNDW7K (the heal list has no lock).
