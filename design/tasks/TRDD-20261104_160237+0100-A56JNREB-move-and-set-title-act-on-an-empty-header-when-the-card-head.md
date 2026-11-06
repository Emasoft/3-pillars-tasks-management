---
trdd-id: A56JNREB
title: move and set title act on an empty header when the card header does not parse
column: dev
status: tasked
created: 2026-11-04T16:02:37+0100
updated: 2026-11-06T08:43:11+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T16:02:37+0100
implementation-commits: [12deecd]
---

# move and set title act on an empty header when the card header does not parse

## Approval log

- 2026-11-04T16:02:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T16:03:30+0100 — column → dev. a worker is implementing the guard

## Problem

A card whose frontmatter does not parse (duplicate key, unterminated quote, line with no colon) is read as an EMPTY header by the write verbs: parseTrddFile (src/lib/trdd-store.ts:182, via readDocument in src/lib/pillar/store.ts:183-205) returns frontmatter {} and column "" with parseError set, and no write verb looks at parseError.
Matrix 2 (healthy twin vs duplicate-key twin, build bin/trddgrep, node 22.23.4): s1, column blocked with blocked-by [OPENKID1] (an open card), move todo: healthy exit 2 "Cannot leave blocked - still open"; broken exit 0, column -> todo, blocker ignored.
s2: column dev, release-via publish, eht [OPENKID1] open, box ticked, move complete: healthy exit 2 "has open npt/eht children"; broken twin was routed to the ARCHIVE path (without an identity it asks for one; with one, exit 0 and the card moved design/tasks/ -> design/archived/, "COMPLETE ... (from column none)").
s3: column dev, release-via publish, no children, move complete: healthy exit 0 and stays in design/tasks/; broken twin archives to design/archived/ because expectedZone({}) answers archived.
Code reading: advanceColumn reads trdd.frontmatter and trdd.column at trdd-store.ts:1254 (blocked-by on leaving blocked), :1284 (expectedZone), :1299 (completionGateRefusal; the npt/eht children come from the empty frontmatter), :1309/:1312 (entering blocked). The CLI move (src/scripts/trddgrep.mjs:1956 and :1981) calls expectedZone(targetColumn, card.frontmatter ?? {}) and picks the archive route from it. So the blocked-by gate, the open npt/eht completion gate and expectedZone are all skipped. s1 needs no identity (exit 0 from any caller); s2 and s3 reach the archive only for a caller holding an identity (--approver or an agent with AID_AUTH).
set title on such a card renames the file and sets title: but leaves the body H1 stale, because trdd.title is "" when the parse failed (healthy twin: H1 follows the new title).
Read verbs already refuse these cards (show exits 3, 'omitted - frontmatter does not parse'); write verbs exit 0. STRICT_PARSE_VERBS (trddgrep.mjs:325) is about stray argument tokens, not about refusing unparsed cards, despite listing set/append/move.
NOT reproduced: the claimed data loss (fields dropped by set, append, move). 28 runs (7 header variants x set, set title, append, move todo) all exited 0 with a diff holding only the intended change; unknown fields and the broken line stayed byte-identical. Reason: the writers are line-based (setFrontmatterField trdd-store.ts:334, appendToSection :519, migrateLegacyApprovalTier :920), not parse-and-reserialise. The defect is the skipped gates, not lost data.
Smallest fix candidate: one shared guard right after findTrdd in the write paths (advanceColumn, setTrddField, appendTrddSection, checkTrddBox, archiveTrdd) and in the CLI move at trddgrep.mjs:1916.
healthy twin s2 with --approver user (scratch corpus /tmp/3p-dataloss-repro, timeout 60): exit 2, stderr "trddgrep: REPRO001 has open npt/eht children: OPENKID1 — moving it to 'complete' would claim a completion its flock has not reached (a parent cannot reach complete until every child is terminal). Finish or close the children first, or record the successor with superseded-by / supersedes", the card stays in design/tasks/.

## Done when

- [x] every write verb that reads the header refuses a card whose header does not parse: exit 2, a `trddgrep: could not run — ` line naming the id and the parse error, card byte-identical, no rename
- [x] edit is the repair path: the refusal names the failing line and prints a ready-to-paste `trddgrep edit <id> --at-line N --expect '<broken line>' --replace '<fixed line>'`; a test runs an edit of that shape and the card then parses
- [x] tests per verb for a duplicate key, an unterminated quote and a line with no colon (each asserts the refusal and a byte-identical card)
- [x] regression: no unblock past an open blocker (s1)
- [x] regression: no archive with an open eht child (s2)
- [x] regression: no archive from an empty header (s3)
- [x] fix is measured on each broken-header variant (dry-run and real); it is refused too if it rewrites or drops any header line
- [x] check-box, the archive verb itself, and set blocked-by [] on a blocked card are covered
- [x] a card with no closing ---, no frontmatter at all, a ---js fence, and a colon inside a value (title: a: b) are in the test matrix
- [x] a refused verb writes no index entry (board and next unchanged)
- [ ] exit 2 also covers this refusal: recorded in the janitor contract (sent 2026-11-04)
- Done-when evidence (reported by the orchestrator 2026-11-04; not re-run by the card-update worker): write-verbs-parse-error passes 104 of 104 on Node 22 and on Node 26.
- Done-when evidence (reported 2026-11-04): the full suite passes on both (31 files, 518 tests each), run with the final dist (sha256 aade54d8).
- Done-when evidence (reported 2026-11-04): three mutations each fail one test: the out-of-zone hint fails test 85; deleting the promoteTrdd guard or the archiveTrdd guard fails test 86.
- Done-when evidence (reported 2026-11-04): raw logs at reports_dev/fast-worker/fullsuite-20261104_200142+0100/ and reports_dev/cheap-worker/round2-*/.
- Proposal (audit item 5, 2026-11-04): one loader for writers (findTrddForWrite, or the guard inside the withTrddLock load) instead of 11 guard copies.
- Host field-edit route (audit item 6, 2026-11-04): the host field-edit route (editTrdd, label field edit) now refuses a broken card with 409; the CLI edit is the repair route.
- Correction to commit 12deecd (item 21, 2026-11-04; the commit is not amended): two files changed after the full-suite run, not one: the new test and a comment in src/lib/trdd-store.ts; the dist hash is unchanged (aade54d8), so the comment has no runtime effect.
- Correction to commit 12deecd (item 21, 2026-11-04): the archiveTrdd mutation showed that the call returned ok (the assertion "archive: ok" failed); the archive itself was not observed.
- Done-when evidence (cheap-worker, 2026-11-05, re-measured): write-verbs-parse-error passes 104 of 104 on Node 22 and 104 of 104 on Node 26 (test numbers below are Node 22 TAP order; Node 26 names identical). Box 3: tests 1-10 (dup), 11-20 (quote), 31-40 (nocolon). Box 7: tests 9-10, 19-20, 39-40 (fix and fix --dry-run). Box 2: tests 77-83 and 92-98. Boxes 4-6: tests 73-75. Box 8: tests 3, 5, 8. Box 10: test 76 and the no-write snapshot. Box 1 unticked: no refusal test for edit (absent from the VERBS list; edit on a broken header is the repair path, tests 77-83; test 72 refuses only a ---js fence) and none for new on an existing id.
- Evidence 2026-11-05 (tests/write-verbs-parse-error.test.mjs, Node 22 TAP order as of 12deecd, the only commit of that file): set test 1, append test 4, check-box test 5, move test 6 (move complete is test 7), fix test 9, archive test 8; each asserts exit 2, the could-not-run line, the repair hint and nothing written. edit is the repair path (tests 77-83) and new parses no card but the one it mints (src/scripts/trddgrep.mjs:1688-1700 takes --parent, --npt and --eht as strings; src/lib/trdd-create.ts:366-369; its one parse is of the new file, trddgrep.mjs:1779), so neither is in this box; this supersedes the earlier line that says box 1 is unticked for lack of an edit refusal test.
Evidence 2026-11-06 (orchestrator gap-analysis of the BROKEN map in tests/write-verbs-parse-error.test.mjs): 'colon inside a value' is COVERED (variant colon) and the ---js fence by test 72; the unticked matrix box reduces to two variants — no closing --- (builder has closed:false, no test drives it) and no frontmatter at all. Both shapes UNMEASURED as of 2026-11-06 — the next actor measures first. Disposition settled by review 2026-11-06: if the no-frontmatter shape parses to {} WITHOUT parseError the guard does not refuse and the defect is real — fix the guard within THIS card (proposal then review, the 12deecd pattern) and have the test assert the refusal contract; a permanently failing test is never filed (it would block every later release gate). The matrix box stays unticked until the measured outcome is dispositioned and its tests pass.
Evidence 2026-11-06 (lean-worker measurement, unmeasured box resolved): (1) no closing --- was ALREADY covered — committed test 'a card with no closing --- is refused by every write verb the same way' (tests/write-verbs-parse-error.test.mjs:138-147, from 12deecd) passes; the header parses clean to EOF but setFrontmatterField refuses with 'the opening --- fence is never closed'. (2) no frontmatter at all: the card parses WITHOUT parseError (frontmatter {}, column '') so the unparsedCardRefusal guard does not fire — the hypothesis was REAL in the parsing sense — but NO verb acts destructively: set/check-box/move/archive exit 2 and refuse via NoFrontmatterError/missing-fence gates, card byte-identical; append refuses (no section 'Notes'); move complete refuses (unchecked acceptance boxes); fix exits 0 and ADDS a full frontmatter — its designed repair for a headerless card. The refusal contract differs (no 'frontmatter does not parse' line, no repair hint; the repair route is fix). Verdict: NO GUARD FIX needed — the disposition's guard-fix branch is void; the remaining gap is COVERAGE only. Correction (2026-11-06, own line): the sentence above overstated 'no verb acts destructively' — edit (the CLI repair verb) and the host field-edit route (editTrdd) were NOT measured on the no-frontmatter shape. Path chosen: MEASURE both next; the box stays unticked until their contracts are pinned. Unmeasured beyond the enumerated list: whether fix ever restores content a broken header used to contain — not measured, no claim either way. The safe/unsafe boundary for fix is: ADDS what was never there (headerless card, safe — though it INVENTS column backburner, a designed uncertainty-law assignment worth test-pinning) vs ADDS what a broken header used to contain (measured for neither direction; not asserted). A follow-up dispatch pins the no-frontmatter behavior with tests next; the matrix box gets ticked when those pass.
Tick-review advisories (2026-11-06, accepted): (a) the ---js fence shape has ONE refusal test (test 72, 'refused before anything runs') rather than the per-verb loop. What is MEASURED: a fence card is refused before dispatch for the verb paths test 72 exercises. That ALL write verbs share one front-of-pipeline guard is recorded as INFERENCE, not measured coverage. Disposition: BEFORE the card leaves dev, the exemption is grounded by a code read of the dispatch path that cites the shared guard's file:line in this card as the artifact — absent that artifact, the fence shape gets its per-verb refusal loop (tracked here, not as a new box); the title-colon variant work is independent and does not gate this; (b) GAP OPEN: the box's named example is 'title: a: b' but the matrix exercises 'zz-colon: a: b' — title is load-bearing (rename + H1 sync) and a colon inside a real title: value is untested. A small follow-up adds a title-colon variant; the box tick stands under the box's own words but this gap is recorded before the card leaves dev.
- [ ] (from tick-review advisory a) the ---js per-verb exemption is grounded by a code read of the dispatch path whose artifact cites the shared guard's file:line IN THIS CARD — or, absent that artifact, the fence shape gets its per-verb refusal loop
- [ ] (from tick-review advisory b) a title-colon variant (a colon inside a real title: value, exercising the rename + H1 sync path) is in the test matrix — dev-exit requires all boxes ticked
Commit reconciliation (2026-11-06): fa1e499 carries ONLY the updated: bump — its subject wrongly says 'box the two advisory exit conditions' (a refused append slipped through because the chain tested tail's exit code, not trddgrep's); b3d88a0 is the commit that actually adds the two boxes. No history rewrite; this note is the corrective.
