---
trdd-id: D70AP7A0
title: a two-word trddgrep search silently drops every word after the first
column: complete
status: archived
created: 2026-11-03T22:49:19+0100
updated: 2026-12-03T12:02:10+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T22:49:19+0100
implementation-commits: [a2a0007, 1f0eb6f]
---

# a two-word trddgrep search silently drops every word after the first

## Approval log

- 2026-11-03T22:49:19+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T03:58:17+0100 — column → todo. a2a0007 and 1f0eb6f: boxes met (236/236); same-instant catch-up
- 2026-11-04T03:58:17+0100 — column → dev. a2a0007 and 1f0eb6f: boxes met (236/236); same-instant catch-up
- 2026-11-04T03:58:18+0100 — column → testing. a2a0007 and 1f0eb6f: boxes met (236/236); same-instant catch-up
- 2026-11-04T03:58:18+0100 — column → ai_review. a2a0007 and 1f0eb6f: boxes met (236/236); same-instant catch-up
- 2026-11-04T04:00:34+0100 — column → human_review. AI review done: a2a0007 and 1f0eb6f, no defect confirmed; the two open notes are boxes on TRDD-YTMZIMXM; waiting for the USER
- 2026-12-03T12:02:10+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column human_review).

## Finding

Measured 2026-11-03 at 1015439 (worker run): trddgrep zzzz probe searches only /zzzz/i and ignores probe, exit 0. A multi-word search is how agents look cards up, so the second word being dropped silently returns matches the caller did not ask for.

## Done when

- [x] decide: join the words as one phrase, AND them, or refuse more than one pattern (exit 2)
- [x] implement and pin with a test, with a mutation
- [x] the help text says which
Decided 2026-11-03 under the USER directive "fix all the tools issues.": the words of a multi-word search are joined into one pattern, as prrdgrep and specgrep already do (it only widens the match).
Correction 2026-11-04: joining NARROWS the match compared with the old first-word-only search (a phrase matches a subset of the cards holding its first word). It widens only what is accepted, compared with refusing more than one word.
a2a0007 (2026-11-04): the words are joined with one space, the same positional.join(' ') prrdgrep and specgrep use (lib/pillar/cli.ts:634), so trddgrep a b equals trddgrep "a b". Flag values never join the phrase, a first word naming a verb stays the verb, and the help says the words match as one phrase, in order. Test: the phrase card against a card holding both words not adjacent, with a mutation.
1f0eb6f (2026-11-04), from the review of a2a0007:
- a stray -- switch on the search path is refused with exit 2, in prrdgrep's wording;
- an invalid regex exits 2 with one line;
- a multi-word miss prints a one-phrase hint;
- search never uses the index (worker read);
- known: a literal word beginning with -- is refused, use a regex such as [-]-no-bump.
Orchestrator run: 236/236, typecheck 27 baseline.
Note: the card sat in backburner while both commits were written; the todo, dev, testing and ai_review entries in the Approval log are a same-instant catch-up.
Review of 1f0eb6f (2026-11-04): no defect. Measured: --no-index is stripped before search (exit 1 on a miss, no refusal).
- open, pre-existing: under --porcelain a miss still prints the prose line, with colour codes, "no TRDD matches" on stdout, and 1f0eb6f adds the hint line to it; a porcelain miss should print nothing (box on TRDD-YTMZIMXM);
- open: the help does not yet say that a word beginning with -- is refused (search it as a regex such as [-]-no-bump) (box on TRDD-YTMZIMXM).
