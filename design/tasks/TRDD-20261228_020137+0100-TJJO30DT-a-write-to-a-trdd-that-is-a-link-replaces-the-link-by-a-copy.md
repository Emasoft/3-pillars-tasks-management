---
trdd-id: TJJO30DT
title: a write to a TRDD that is a link replaces the link by a copy
column: dev
status: tasked
created: 2026-12-28T02:01:37+0100
updated: 2026-12-28T02:35:56+0100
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
approval-datetime: 2026-12-28T02:01:37+0100
---

# a write to a TRDD that is a link replaces the link by a copy

Found on 2026-12-28 by the simulations of TRDD-PA2DC9T1, in 0.5.0 and not tried on the code of today: a card in design/tasks that is a link to a file elsewhere was a file of its own after set, and the file it had led to was left as it was. Two cards with one id and different text are the result.

## Acceptance

- [x] it is tried on the code of today, and either the file behind the link is written or the write is refused with the reason, held by a test

## Notes

2026-12-28: the code of today does it too, with set, append, check-box, edit and move. Decided: a document that is a link is refused by every writing command of trddgrep, prrdgrep and specgrep, with the file it leads to. It is not followed, because the link can lead out of the corpus, where no lock and no check holds. fix, which alone wrote the file behind the link, refuses it now too. A card in a linked folder is a file of its own and is written as before.

## Approval log

- 2026-12-28T02:01:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-28T02:35:53+0100 — column → dev. small and tried; work for the release after the next. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
