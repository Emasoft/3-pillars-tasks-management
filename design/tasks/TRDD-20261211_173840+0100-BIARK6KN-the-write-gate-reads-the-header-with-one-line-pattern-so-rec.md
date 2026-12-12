---
trdd-id: BIARK6KN
title: the write gate reads the header with one line pattern so record fields may be forged through edit
column: design
status: tasked
created: 2026-12-11T17:38:40+0100
updated: 2026-12-12T08:13:20+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-11T17:38:40+0100
---

# the write gate reads the header with one line pattern so record fields may be forged through edit

Read from candidateFrontmatter and the edit guard on 2026-12-11 by a worker and the turn reviews, none of it run. Probable routes past the record-only and column gates: a bare carriage return in a replacement; a card with CRLF line ends; a quoted key or a space before the colon; an edit of a file outside a known zone folder; an edit of an unclosed header that does not close it. These cover approval and mandate fields too, not only the recorded column. Whether the released 0.2.4 has them is not checked. Related: TRDD-DOS2IZ6H, TRDD-4SA57UYG.

## Acceptance

- [ ] each route is run on a scratch card, and every one that writes a record-only field is refused, held by a test

## Notes

- 2026-12-11, one more route, read from source and NOT run: the editTrdd path (host app field edit) refuses a record-only key only by exact name, and setFrontmatterField writes the key and value as given. A key with quotes or a trailing space, or a value holding a newline, may get a protected field written. The command-line matrix now running does not cover this path.
- 2026-12-12, RUN (matrix of 20 cases on scratch cards, read by me in full: reports_dev/cheap-worker/20261212_062740+0100-biark6kn-matrix-r3.md; harness script tests_dev/biark6kn/matrix.mjs). Controls behaved: benign edit accepted, plain approval-judge and an LF column edit refused, on both builds. On THIS branch these edit/set spellings wrote approval-judge and the reader returned the forged value: double-quoted key, single-quoted key, escaped key, space before colon, merge key, bare CR, fake fence line, CRLF card plain write, and set with a quoted key; a CRLF card also let the column change to todo. Released 0.2.4 shows the same ten plus the newline route, so it is affected. The plain newline route is refused on this branch. NOT TESTED on either build: card in a sub folder or other folder (the verb cannot find it) and an unclosed header (edit refused without --no-bump; with --no-bump the line is written and the card no longer parses). Worker breached the tool contract in setup only (node -e, pipes, Read); matrix rows come from the script. The author main-agent@scratch is refused by this branch and accepted by 0.2.4.
- 2026-12-12, corrections to the result note above. Count: nine routes wrote the record-only field approval-judge (one of them is a set call, the rest are edit spellings) and one more route (CRLF card) changed the column; so a record-only field CAN be written. Whether anything honours a forged value is unchecked: in src only the doctor lint reads approval-judge (src search, TypeScript), and the approval watchdog it names is outside this repo; the scratch cards still read approved=false. Also found: an edit that indents the line (two leading spaces) was accepted on both builds and left the card unparseable (show exit 3). The matrix reader was plain gray-matter, not the plugin parser, so "reader returned the forged value" is by that reader; the harness is sound by its controls, the script was not read by me. Exploit spellings stay on this card, so the card text itself is the exposure until fixed: keep the branch unpushed.
- 2026-12-12, advisor check: set <id> approved true is ACCEPTED on a clean scratch card needing user approval (own card opened). Together with the forged approval-judge routes this means the full approval record can be written by generic verbs. approvalRecordEdits (trdd-store.ts 1138-1161) keeps an existing approved: true, so a later real approval would not overwrite it. Fix scope: judge the header with the plugin parser on prev and next (compare protected fields on parsed data), canonical form for introduced header lines, one key validator shared with T35WE35V, and the zone-less branch also running the protected-field check. Replay the rule over design/ first, a test red on HEAD before the fix, designed by an expert and reviewed by a different one (G85.3, G86.3).
- 2026-12-12, replay done (read by me, classifier script read in full): 657 cards under tasks, proposals and archived, 11685 header lines, 0 not plain `key: value` or continuation, 0 CRLF files, 0 bare CR, 0 unclosed headers. A rule that only accepts plain `key: value` on lines an edit introduces would refuse nothing that exists today. Limit: an indented or `- ` line right after the opening fence counts as canonical in that script.

## Design

- DESIGN (main agent, fallback of G85.3 because no card-domain expert agent exists; review by a different agent owed, G86.3). Cause: the gate reads the header with a line pattern while every reader parses it as YAML, so any spelling the pattern misses is invisible to it. Change: (1) JUDGE WITH THE READER: in the pre-write check join prev and next lines, run the plugin parseFrontmatter on both, and compare every protected field (record-only list plus approved, plus write-once) on the parsed data; any difference is refused. If prev parsed and next does not, refuse (covers indent and unclosed-with-no-bump). If prev did not parse (repair path), next may fail too, but the old line-pattern check still runs on introduced lines. (2) CANONICAL FORM on introduced header lines only: a changed or added line inside the header must match ^[A-Za-z][A-Za-z0-9_-]*: ?[^\r\n]*$ or be a continuation line; no lone CR. (3) setFrontmatterField and set: field must match the key pattern, value one line, no CR or LF; one shared validator, also used for T35WE35V. (4) the zone-less branch of the edit guard runs the same protected-field check. (5) approved joins the record-only list only if no other writer needs a generic write of it: the implementation plan must list every writer first. Must not break: write-verbs-parse-error repair, benign CRLF edits, values with colons or quotes, flow lists, move/promote/archive writers. Tests: one test file, oracle is the plugin parseFrontmatter, the 20 matrix cases plus complex keys, tags, anchors, escapes, flow mappings and Unicode line separators, each seen RED on HEAD before the fix.
- DESIGN AMENDMENT 2026-12-12 after harness review: (a) a continuation line (leading space, tab or "- ") is accepted only when the nearest line above it inside the header is a key line or another continuation, so an orphan one directly after the opening fence is refused; the replay must be run again with that rule before the fix lands. (b) Explicit test cases before implementation: duplicate keys (js-yaml 3 throws, gray-matter may differ), a protected field arriving through a spelling the parser normalises, BOM, trailing spaces after a fence, a `---` inside a block scalar; any case where the gate and gray-matter disagree on where the header ends is refused. (c) The reviewer agent is a generic backend architect, not an expert of this card domain, so G86.3 is met only nominally; a second review by a security-minded agent is owed before the fix leaves design. (d) Exposure: this card and its notes hold the bypass spellings; the owner chooses between a private advisory and fix-then-push, and the branch stays unpushed meanwhile. Held on purpose and uncommitted: the K07 spec proposal and the C311PDCE card.

## Approval log

- 2026-12-11T17:38:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-11T17:54:34+0100 — column → design. Running each route on scratch cards.
