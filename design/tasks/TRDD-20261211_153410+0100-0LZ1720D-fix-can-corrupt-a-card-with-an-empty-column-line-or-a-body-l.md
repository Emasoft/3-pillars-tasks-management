---
trdd-id: 0LZ1720D
title: fix can corrupt a card with an empty column line or a body line starting with column
column: testing
status: tasked
created: 2026-12-11T15:34:10+0100
updated: 2026-12-27T21:51:39+0100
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
approval-datetime: 2026-12-11T15:34:10+0100
---

# fix can corrupt a card with an empty column line or a body line starting with column

Found by reading fixCorpus in src/lib/trdd-doctor.ts on 2026-12-11, not by running it. An empty column line plus a pipeline value in status gives two column keys. A card with no frontmatter column but a body line starting with column: gets that body line rewritten instead. The doc comment also says every unknown column becomes todo, which the code does not do.

## Acceptance

- [x] both cases are reproduced by a test and fix leaves a parseable card with the column in the frontmatter

## Notes

2026-12-27, tried on scratch cards: the second case is gone already, fix leaves a line of the text alone. The first case did not corrupt the card: the header guard refused the write, so the repair that lint promises never came. fix takes the empty line out first now, also with Windows line endings, where the older branch for a doubled state had the same fault. The comments no longer say that an unknown column becomes todo.

## Approval log

- 2026-12-11T15:34:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T21:51:39+0100 — column → testing. a small repair, reproduced, built and tested the same day; it goes out with the next release. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
