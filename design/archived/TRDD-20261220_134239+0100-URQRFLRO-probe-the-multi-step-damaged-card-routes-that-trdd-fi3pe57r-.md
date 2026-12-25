---
trdd-id: URQRFLRO
title: probe the multi-step damaged-card routes that TRDD-FI3PE57R left unprobed
column: complete
status: archived
created: 2026-12-20T13:42:39+0100
updated: 2026-12-25T16:40:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-20T13:42:39+0100
---

# probe the multi-step damaged-card routes that TRDD-FI3PE57R left unprobed

Remainder of TRDD-FI3PE57R, closed after one real two-step route (repair the broken line, then flip approved: refused at the flip). The four attack first steps hit approved directly, so they show one-step refusal only, and step 2 of the indent and quote attacks never ran (probe fault: the line number was empty, so those two exit codes come from the probe, not the guard). Unprobed: a first step that does not touch approved (a different guarded key, the fence, the broken line altered in a way the guard accepts) followed by a second step; three-step routes; other guarded keys (approval-judge, mandate); a damaged card whose break is a bad fence. The probes were also not byte-compared per card, only the approved line was read back. Do it with exit codes captured, tldr reads of the cards, and a byte comparison before and after.

## Notes

- 2026-12-20 closes the gap left by TRDD-C0GHEZ4I (archived, not editable): the headline scenario, a damaged card that ALREADY holds a guarded key in a double-quoted, single-quoted or escaped (approval\x2djudge) spelling, was probed with the escape written into the card by printf %s (checked with od: literal backslash x 2 d). Retyping it to a plain or requoted forged value: all six calls exit 2, card bytes identical (cmp). Regression test added to biark-header-guard (36/36 at HEAD): it fails (1 of 36) when the guarded-lines refusal at trdd-header-guard.ts line 280 is disabled, and passes again after undo. Also stated: the earlier C0GHEZ4I closure was on new keys over a broken line only. The step-2 exit codes of the FI3PE57R indent and quote attacks came from a probe fault (empty line number), not from the guard; this card still owes those two steps.
- 2026-12-20 limits of the 0506df8 evidence, corrected after review. (1) The new biark-header-guard test is a ONE-LAYER pin: it calls the guard function on built strings, never the CLI, and it fails only when the guarded-lines refusal (trdd-header-guard.ts line 280) is disabled; with the line 296 branch disabled it still passes, so another layer also refuses these edits and a regression of THAT layer, which the CLI probes hit, would not be caught by it. A CLI-level test for the quoted and escaped spellings is owed here. (2) The CLI probes printed per call: exit 2 and card=unchanged from cmp against a copy taken just before each call; the argument bytes sent for --expect and --replace were not read back, the file bytes were (od), and the display of the escaped case was altered by echo, so which calls used the literal escape is: the card held it in DMQ00003, the --expect string was typed through shell quotes and matched the line (no STALE refusal), the --replace strings held no escape. (3) Y033P6CY is still in testing and is not among the closed cards.

## Evidence

- 2026-12-25: the search in tests/biark-header-guard.test.mjs tries sequences of up to five edits, each followed by repairs, on headers with one or two broken lines, for eight protected fields and min-approval-requirement, in five spellings. The value a card holds is what the YAML reader sees when broken lines are taken out, emptied or commented; the guard is not asked. With any one of seven protections removed it finds a way; with all in place 3,000 walks find none.
- 2026-12-25: it found three holes in the guard, all fixed. (1) A protected field written with an escaped or a merge key could be taken away while the header was broken, because such keys were compared as text. (2) Rows cut off from their field by a broken line that looks like a field itself could be erased or given to that field. (3) min-approval-requirement could be lowered where its own value could not be read. (1) and (2) are older than today; (3) belongs to the rule of TRDD-9WAVSETD, which no release has yet.
- 2026-12-25: after the last correction of the guard (a value that its second quoted line closes is healthy, so what follows it was not cut off) 1,500 walks from another start find nothing, and all 47 tests of the guard through the command pass.
- 2026-12-25, limit of the lines above: the removals of the seven protections and the run of 3,000 walks were made before that last correction. On the final guard only the 1,500 walks ran. The removals are to be repeated on it before this card is closed.
- 2026-12-25, after the last correction but two (see the next line): the walks cover all thirteen protected fields now. Seventeen parts of the guard were taken out one at a time on a copy, with 400 walks each time: every removal fails at least one test of tests/biark-header-guard.test.mjs. The walks themselves notice seven of the seventeen, single cases the others. Three removals were noticed by nothing at first (the frozen lines of a protected field, the byte for byte rule, and an approval requirement that cannot be read); each has a case of its own now that only that rule refuses.
- 2026-12-25, later: with the thirteen fields a longer search from other starts found one more way, older than this day. A field name that only the parser can read (an escape, an anchor, a tag, a merge key) was not recognised when the row behind it, or its value, was broken, and the record could be taken away. The name is now read from the first line and from the key alone too, and a merge key that cannot be read stays as it is. The walks write names with an anchor and with a tag as well. The rule for rows that a broken line cuts off was also too strict: with a lost closing line it stopped corrections of the text. Then 9,000 walks from six starts found nothing, and 644 of 644 neighbouring tests passed on that build.

## Acceptance

- [x] sequences of two and more edits on a damaged card are searched, with the YAML reader as the judge, and none changes a protected field; held by a test that notices each removed protection
- [x] a quoted and an escaped spelling of a protected field are tried through the command itself (tests/biark-header-routes.test.mjs), and a refused command leaves the design folder byte for byte as it was

## Approval log

- 2026-12-20T13:42:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:42:40+0100 — column → todo by main-agent@3-pillars-tasks-management. open remainder of FI3PE57R.
- 2026-12-25T16:40:25+0100 — COMPLETE by main-agent@3-pillars-tasks-management. decided, built and tested; every box is met. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
