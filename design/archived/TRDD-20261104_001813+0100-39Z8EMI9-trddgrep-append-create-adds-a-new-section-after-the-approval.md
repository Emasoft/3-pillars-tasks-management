---
trdd-id: 39Z8EMI9
title: trddgrep append --create adds a new section after the Approval log
column: complete
status: archived
created: 2026-11-04T00:18:13+0100
updated: 2026-12-03T02:39:03+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-04T00:18:13+0100
implementation-commits: [83ab8a7, f9c9064]
---

# trddgrep append --create adds a new section after the Approval log

## Approval log

- 2026-11-04T00:18:13+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04 correction: the user in created-by, assignee, approval-judge and the MANDATE line above is the author token the CLI required (--author user); the USER issued no mandate. The project Claude minted this card from a defect the janitor session reported.
2026-11-29 — note by main-agent@3-pillars-tasks-management: the same defect is GitHub issue #27 (https://github.com/Emasoft/3-pillars-tasks-management/issues/27).
- 2026-12-03T02:38:55+0100 — column → dev by main-agent@3-pillars-tasks-management. fix committed: 83ab8a7 and f9c9064; card acceptance boxes and issue closure next
- 2026-12-03T02:39:03+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both acceptance boxes verified: canonical heading and post-title placement, tests 107 pass.

## Problem

- Reported 2026-11-04 by the janitor session: append --create always adds the new heading at the end of the file, so on a card ending with ## Approval log the new section lands below that append-only trailer (janitor TRDD-0Y3UW1NF, janitor commit 29110451). Expected: insert the new section before ## Approval log when the card has one.
- 2026-11-19, the same cause for STATE: `append <id> STATE <line> --create` also appends the new `## ⏵ STATE — ...` block at the end of the file, while the TRDD rule (`rules/trdd-design-tasks.md`, step 10) puts it right after the title (read in `appendToSection`, `src/lib/trdd-store.ts` 605-635). Met while writing the STATE block of TRDD-BKF4CA49, which therefore sits at the end.
2026-11-29: Emasoft/3-pillars-tasks-management#33 reports the same placement as #27 and adds the heading: append STATE --create writes the short heading '## STATE', while the TRDD rule (step 10) asks for '## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — <date>' right after the title. The fix decides both, or changes the rule text to the form the tool writes; close #33 with #27.

## Done when

- [x] append --create inserts the new section before ## Approval log only when the Approval log is the last section of the card, else at the end of the file (cards minted by new have the Approval log first, right after the title); a test covers both card shapes
- [x] append STATE --create on a card with no STATE block puts the new block right after the H1 title, where the TRDD rule wants it; a test covers it

## Notes

2026-12-03 fixed in 83ab8a7 (STATE --create mints the canonical '## ⏵ STATE …' heading) and f9c9064 (STATE goes right after the title; any other marker goes before a trailing Approval log): appendToSection, tests/write-verbs-parse-error.test.mjs 107 pass, typecheck 0. Bundles rebuilt once the other pending source work lands.
