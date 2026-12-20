---
trdd-id: XTWFDBEX
title: set edits a finished card that the rules freeze
column: complete
status: archived
created: 2026-12-13T05:29:21+0100
updated: 2026-12-20T13:14:32+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-13T05:29:21+0100
blocked-by: []
implementation-commits: [570e651, 6ea8584, a875598, 8eaa528, c633c35, 8e26bb6, de6c6bc, cd8a438, c2aae72, 7252601, ae30e81]
---

# set edits a finished card that the rules freeze

Observed 2026-12-13: set <id> eht [] exits 0 and writes on a card with column complete that still sits in design/tasks. IND rule 12 allows only updated and superseded-by there. editTrdd validates that; the set verb does not appear to call isDefinitiveCard (by a reference search, not yet traced). Also check append, check-box, and fix writing the derived flag on a finished child. Decide which writers must refuse, with tests.

## Notes

Tracks GitHub issue 62.
2026-12-18 writer decision: on a finished card set (other than superseded-by), edit, check-box and append (other than Approval log) refuse; move stays allowed as the closing and archiving path; fix stays allowed for mechanical repairs, including the derived flag (decided on TRDD-Y033P6CY).
2026-12-18 tests/frozen-card-writes.test.mjs: set eht, set title, edit, append to an existing section and check-box all fail to refuse on a finished card (5 red), 5 controls green. Implementation waits for the BIARK6KN writer changes, which touch the same writers; TRDD-BIARK6KN lands first.
2026-12-18 edit exceptions on a finished card follow the archived-zone correction verdict, the same rule set, not a second one.
2026-12-18 ruling after review, replaces the earlier wording of the edit and set exceptions: set on a finished card allows superseded-by and updated; append allows the Approval log; edit allows only the false state claim correction and its own updated stamp. superseded-by and Approval log changes go through set and append, not edit. An archived card still refuses set and append entirely, unchanged by this card.
2026-12-18 found on a scratch card: the edit exemption for the updated: line on a finished card accepted more than a single value. Tighten it to one line with one value, with a refusal test, before this card moves.
2026-12-18 conditions for the finished-card exceptions, sent to the worker: the header updated: change is exempt only as one valid local-offset value not in the future with an unchanged line count; set updated refuses a future value; an Approval log append must refuse text that would open a heading. Probes on the branch build showed each of the three holes.
2026-12-18 reproduced at a875598: edit rewrites the body of a finished card whose column is quoted, because it reads the raw line while set reads the parsed value. Sent to the worker. A card with no column, an empty column or only status: is not finished for any verb and stays so.
2026-12-18 reproduced after 8eaa528: a finished card whose header does not parse has no repair route, since edit refuses it as finished while fix and move point to edit. Sent to the worker.
2026-12-18 repair rule for a finished card whose header does not parse, replaces the wider one sent first: header lines only, same line count, column unchanged, each changed line keeps its key, and either the new header parses or that line was broken alone and now parses. Probes after 8eaa528: single-quoted and commented columns refuse a body edit; a false state claim on a quoted card can still be corrected.
2026-12-18 final repair rule, replaces both earlier ones: on a finished card whose header does not parse, edit may change header lines only, with the line count and the closing --- unchanged, the column unchanged and the updated: conditions holding. The per-line conditions were dropped because they left duplicated-key cards unrepairable. Healthy header lines can change on such a card, accepted since only a hand edit breaks a finished card (read from code, not run).
2026-12-18 open, inferred and not run: on a finished card whose closing --- is mistyped or missing, the repair rule may refuse to restore the fence, leaving no verb route. The worker was asked to probe it. On a finished card with a broken header, title, trdd-id, min-approval-requirement and other unguarded header fields can change while the header stays broken.
2026-12-18 reproduced: a finished card with no closing --- accepted a body edit. Rule sent to the worker: the header region ends at the first --- or blank line, the column is judged from it, nothing after it may change, and a duplicated updated: line may be emptied. Correction to the earlier note: a hand edit is not the only way to break a header, a merge conflict could too (inferred). Repeat the quoted-column broken-header probe on the final build.
2026-12-18 final header rule, replaces the blank-line boundary which failed open on a blank line above column: (read from the rule, not run): on a broken or unclosed card the title heading is the boundary, any column: line before it naming a finished column counts, and nothing from the heading down may change. The no-fence write was reproduced with a healthy title too. v0.2.4 does have a partial freeze (field gate and section creation); issue 62 is about the routes it misses.
2026-12-18 to test on the delivered build: two-step repairs that move the heading boundary (overwrite the blank line above the title, or write a blank and a # comment above column:); the boundary must be the same before and after an edit. v0.2.4: only the refusal to create a section through append is taken as released behaviour; its field check may be library only, not verified.
2026-12-18 more cases for the delivered build, not run: a comment line starting with a hash right after the opening --- or after a blank line above column: would be taken for the title heading, so the card would count as not finished; check that the refusal tests also run with --no-bump.
2026-12-18 reproduced on the committed build: a finished card with no closing fence and a comment line right after the opening --- accepted a body edit, so the heading boundary fails open there. Fix after the worker report. Also by review: the two last tests, blank line above column: and no blank before the heading, were never seen failing.
2026-12-18 decision, to build after the current worker reports, not run yet: drop the title heading boundary. When the previous header does not parse or is not closed and any column: line anywhere in the previous text names a finished column, allow edit only as a one step repair: the new header is closed and parses, its column is that finished one, line count unchanged, changed lines no lower than the new closing fence, updated: conditions hold. Otherwise unchanged behaviour. Accepted limit: two broken lines in a finished header need a hand edit. Also test that a repair cannot alter a guarded field, and run move-gate, move-derived-flag-gate, record-column-fields, set-title-rename and prrd-add-edit on the final build.
2026-12-18 replaces the one step decision of e12cd64, which let an edit choose the new closing fence by writing --- into the body. Rule to build: on a finished card whose header does not parse, edit is allowed only when the previous header is closed, the new header is closed on the same line and parses, the changed line is above that line, the column is the same finished one and updated: conditions hold. Any closing fence defect, or two broken lines, needs a hand edit, and the fix and move messages must say so for finished cards. Remove the title heading boundary and the synthetic previous header. The comment case is reproduced again at the current HEAD.
2026-12-18 by review, added to the rule sent to the fresh worker, not run: refuse the repair when a hash-space line lies between the opening --- and the closer; detect a finished column even with an unterminated quote; messages say a broken line may be repairable with edit, otherwise by hand.
2026-12-18 open after the last worker round, from review, not run: the header guard verb-mode message can offer edit for a finished card that edit will refuse (archived, or a hash-space header line). Check on the final build.
2026-12-18 known limit until fixed, from review, not run: the header guard verb-mode message may offer edit where the edit gate refuses (archived card or hash-space header line). Both workers were stopped; the main agent runs the final checks on 7252601.
2026-12-18 verified by the main agent on b5f1a35: build, check-bundles and typecheck exit 0; 17 test files pass, frozen-card-writes rerun alone 63 of 63 after ae30e81 changed it mid run; full suite not run. Scratch probes refuse a body edit with a header comment and no closer, a --- written into the body, an append and an unterminated column quote. Final behaviour: a finished card with a closing fence defect or two broken lines is repaired by hand.
2026-12-18 correction on the scratch probes: of the first four, the append was refused by the older parse error, not the freeze. Rerun on clean cards: two line updated:, a heading through the Approval log, a quoted column, a missing closer and append --create under a mistyped closer are all refused by the freeze. A finished card with a hash-space header line also needs a hand repair. Cards in testing; an independent review of the source diff was ordered. No worker report exists.
2026-12-18 the earlier append --create probe lacked the later --- fence; rerun with closer ---- and a later --- in the body: see the next commit message for the result.
2026-12-18 result of that rerun: with closer ---- and a later --- in the body, append --create on the finished scratch card was refused as finished, exit 2.
2026-12-18 review (reports_dev/code-reviewer/20261218_204530+0100-issue62-review.md, gitignored): set updated accepts padded or empty values; broken-header judging misses column spellings and reads body lines; a damaged opening fence leaves a finished card writable; one batch edit may rewrite every header line; a CRLF claim correction is refused; an Approval log append may add an open box; four test assertions cannot fail. All accepted and being fixed.
2026-12-18 correction to the line above: the batch edit probe rewrote title, task-type, eht, implementation-commits, owner and updated, not every header line (trdd-id, column and status stayed). The intact-card refusals were probed on one complete card in tasks only.
2026-12-18 found by reading, not yet reproduced: fix on a card with a stray --- above column: sees no column and rewrites the real finished column line with a default, which unfreezes it. To fix after the current change is committed.
2026-12-18 the review fixes are in 630b566 (sources and test), 075c16d (bundles only, despite its subject) and 90c0490 plus the commit after it (fix verb). 630b566 and 90c0490 are automatic commits; squash them at release.
2026-12-18 correction to the testing reason: not every one of the files ran on the final build. After the trdd-doctor changes only frozen-card-writes and the 14 doctor-related files ran again.
- 2026-12-20 fresh run: frozen-card-writes 73/73 at HEAD, and the full pytest run 3 of 2026-12-20 passed every Node group (its one failure was hooks-kit timing, IEYM490T). Live probes on a scratch card archived by move: set eht, set title, append and check-box --uncheck all exit 2 (archived cards are immutable). A finished card still in tasks/ (published, live) was not probed live; the test file holds it, incl. the stray fence case at line 673.

## Acceptance

- [x] set, edit, check-box and append refuse to change a finished card except the allowed exceptions, held by frozen-card-writes (box added 2026-12-20 by the main agent, the card had none; the finished-card-in-tasks route was held by the test only, not probed live now)

## Approval log

- 2026-12-13T05:29:21+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T08:14:25+0100 — column → todo. open issue 62, inside the standing order to fix every open issue.
- 2026-12-18T08:35:59+0100 — column → dev. red tests are being written.
- 2026-12-18T09:26:36+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
- 2026-12-18T15:45:01+0100 — column → dev. the BIARK6KN writer changes it waited for are committed and verified. Cleared blocked-by (--clear-blocker override).
- 2026-12-18T20:07:46+0100 — column → testing. verified on build, typecheck and 17 test files; closes after the full suite.
- 2026-12-18T20:51:04+0100 — column → dev. code review found a critical and seven important holes.
- 2026-12-18T22:15:37+0100 — column → testing. review findings fixed; 26 single test files pass; full suite waits for the push.
- 2026-12-20T13:14:32+0100 — COMPLETE by main-agent@3-pillars-tasks-management. frozen-card-writes 73/73, full run node groups green, archived probes; tasks-zone finished route by test only, disclosed.
