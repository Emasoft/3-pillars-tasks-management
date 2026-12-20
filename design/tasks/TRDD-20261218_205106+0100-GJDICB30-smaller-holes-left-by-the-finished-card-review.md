---
trdd-id: GJDICB30
title: smaller holes left by the finished-card review
column: todo
status: tasked
created: 2026-12-18T20:51:06+0100
updated: 2026-12-20T14:35:38+0100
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
approval-datetime: 2026-12-18T20:51:06+0100
---

# smaller holes left by the finished-card review

From the review of TRDD-XTWFDBEX, reproduced there and below its blocking bar. (1) append can land outside the Approval log when a fenced example of that heading precedes the real one or a level-1 heading follows it, and a heading spelled with two spaces plus --create adds a second one. (2) The one-line claim correction accepts free prose after the corrected claim and can rewrite a claim-shaped line inside a code fence. (3) set superseded-by takes any prose, and on a legacy card also renames approval-tier.

## Notes

2026-12-18 two gaps kept by the XTWFDBEX fix: (4) a broken header written in flow style, a mapping in braces, is not scanned for a finished column; (5) an open card whose first --- line is damaged and whose body shows a finished column example is frozen and needs a hand repair.
2026-12-18 decided: the finished-column scan of a broken header stays whole-file, because cutting it at a --- line can unfreeze a finished card. Kept gap (6): an open card with a broken header and a finished column example in its body is frozen and needs a hand repair.
2026-12-18 more gaps kept: (7) a card whose header parses without a column key, such as an old status-only card, is frozen when any line reads as a finished column; (8) on a damaged-opening card a bumped edit still advises --no-bump, which is then refused; (9) no test targets the by-hand repair message for a damaged opening, and the blank or comment line spelling was never run without its fix.
2026-12-18 gap (10): fix and lint also skip an ordinary column-less card whose body shows a finished column example, and the lint message then blames a stray fence line.
2026-12-18 gap (11): a finished card still takes an Approval log append that holds a home folder path, and is then archived unchecked because it is frozen.
2026-12-18 gap (11) is closed by 59b5633, which judges finished cards at archive time.
- 2026-12-20 gap (1) first half fixed: append no longer lands inside a fenced example of the same heading (reproduced on the branch build before the fix: the line was written inside the fence), and the section end search skips headings inside fences. fencedLineMask moved to src/lib/pillar/fence-mask.ts (cli.ts re-exports it). tests/append-skips-fenced-heading.test.mjs 3/3; with trdd-append-create-blank-line, frozen-card-writes, biark-header-guard, prrd-add-edit 172/172; build, check:bundles, typecheck pass. STILL OPEN on this card: the level-1 heading that follows the log, a heading spelled with two spaces plus --create, and gaps (2) to (10). The card stays open.
- 2026-12-20 gap (3) first half fixed: set superseded-by refused nothing before (prose such as 'some free prose here' exit 0 on the branch build, reproduced). It now refuses anything that is not a list of 8-character ids with an optional TRDD- prefix, brackets optional ('not an id list', exit 2, card unchanged); the form frozen-card-writes already pinned ([TRDD-id]) still passes, and move --superseded-by keeps its narrower one-id grammar. Test added to frozen-card-writes (74/74; with the other four files that mention superseded-by 165+). Still open: set also renames approval-tier on a legacy card (second half of gap 3), the level-1 heading case and the two-space heading with --create (gap 1), and gaps 2 and 4 to 10.
- 2026-12-20 gap (2) fixed, both halves reproduced first (library layer, archivedCorrectionVerdict, tests/claim-correction-shape.test.mjs red 2 of 3 before the fix): (2a) a corrected claim followed by free prose was accepted because bodyClaimKey reads only the clause before a dash or parenthesis; the replacement must now be the bare position (letters, spaces, hyphens, no ' - ' or dash clause). (2b) a claim-shaped line inside a code fence, a quote or the header was treated as a claim and could be rewritten; the previous line must now be one the claim walker reports (bodyStateClaimLines), checked on the CR-stripped lines so a CRLF card still corrects. Test file 3/3 green after the fix with a CRLF control; 89 over the files that mention claims; build, check:bundles, typecheck pass. The CLI path could not be probed live: an archived card is immutable on this branch and a finished card in tasks/ was not set up. Still open on this card: gap 1 rest, gap 3 legacy approval-tier rename, gaps 4 to 10.
- 2026-12-20 gap (1) second half fixed, both cases reproduced first on the branch build: a level-1 heading after the log made append write after the appendix at the end of the file; a heading spelled with two spaces plus --create added a second look-alike section. Now a level-1 or level-2 heading outside a fence ends the section (a ### subheading does not), and heading matching collapses runs of white space. Two tests added to tests/append-skips-fenced-heading.test.mjs; 175 on the five neighbour files, 728 over the 23 files that mention append; live reprobe on the final build lands both lines under the real log. build, check:bundles, typecheck pass. Gap 1 is now closed; still open: gap 3 legacy approval-tier rename and gaps 4 to 10.
- 2026-12-20 evidence added for gap (1), after review: (a) red on old shown: with both rules reverted in a build, the two new tests fail (2 of 5) and pass again after the undo and rebuild; (b) callers of the shared section code enumerated with tldr references: appendToSection is called at trdd-store.ts lines 562 (appendApprovalLog) and 2257 (appendTrddSection), findHeadingLine at 668 and 2248; appendApprovalLog is called from promote, the column advance and a third site at 1991; 24 test files named for move, promote, archive, refuse, approval, column, lifecycle, blocker, supersede, derived, claim and gate pass 265/265; (c) a heading with a tab is refused by the one-line gate before matching, a heading with a non-breaking space now matches the real section (white-space collapse uses the regex white-space class, so Unicode spaces count); (d) a note line that starts with '# ' IS a level-1 heading and ends the section on the next append, by design. So the wording 'Gap 1 is now closed' of the note above means: fixed, red-on-old shown by mutation, callers enumerated; not probed: a promote or archive write that reaches the log after a level-1 heading by a live run.
- 2026-12-20 gap (3) second half probed, decision: on a scratch legacy card holding approval-tier: 2, set <id> severity high exit 0 and the header now reads min-approval-requirement: manager (the legacy field is gone) and severity: high. The mapping is the documented one (2 to manager) and the governance rule says a legacy field is migrated on next touch, never in a mass rewrite, so this is kept as intended behaviour, not a hole. A card that wants the migration refused on set would be a new card. Open on this card: gaps 4 to 10 (broken-header and finished-card edge cases, most inferred, none probed this round).
- 2026-12-20 gap (3) second half, evidence completed after review: read from code: TIER_TO_REQUIREMENT maps 0 none, 1 chief-of-staff, 2 manager, 3 user; migrateLegacyApprovalTier rewrites only a lone legacy number or a pair that already agrees, and does nothing when min-approval-requirement is declared and differs; min-approval-requirement is NOT in the header guard's GUARDED_KEYS (record-only fields, write-once fields, approved, column), so a generic set may carry the migration. Probed live on scratch legacy cards that were already approved (approved: true, a main-agent judge): tiers 0, 1, 3 each exit 0 with the mapped value and approved/judge unchanged. Lint after: APPROVAL-NO-TOKEN and META-MISSING warnings only, and no APPROVAL-INCONSISTENT even for tier 3 (user) beside a main-agent judge. The migration is faithful and does not touch the approval record, so it stays; the missing finding is a lint question, carried on the card opened for it. Tier 2 was probed before, on a card with no approval record.

## Approval log

- 2026-12-18T20:51:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
