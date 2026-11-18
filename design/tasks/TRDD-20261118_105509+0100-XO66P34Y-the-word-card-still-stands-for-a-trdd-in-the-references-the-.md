---
trdd-id: XO66P34Y
title: The word card still stands for a TRDD in the references, the README, the skills, the CLI text and the tests
column: backburner
status: tasked
created: 2026-11-18T10:55:09+0100
updated: 2026-11-18T10:55:09+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:55:09+0100
---

# The word card still stands for a TRDD in the references, the README, the skills, the CLI text and the tests

## Issue

Left open on purpose by commit c112640 (TRDD-JEYSRYVK). The USER, 2026-11-18: "cards are temporary scratch files. TRDDs are the building blocks of a projet". The two rule files no longer call a TRDD a card, but the rest of the repository does. Counted with grep by whole word (card, cards) on 2026-11-18 before that commit: `rules/references/trdd-design-tasks-full.md` 35, `rules/references/universal-kanban-3p300-columns.md` 4, `rules/references/prrd-design-rules-full.md` 1, `README.md` 12. Seen by the main session in the output of the tool: the board prints "1 open cards (design/tasks)". By a worker's report, not read by the main session: comments in `src/lib/trdd-doctor.ts` (lines 1897 and 1904) and `src/lib/authorization.ts` (line 1037) say "TRDD card". The skills, the commands, the lint messages and the tests were not counted.

## Task

1. Count every use by file kind (rules references, README and docs, skills and commands, CLI strings and lint messages in `src/`, tests that pin those strings, comments).
2. Replace the uses that mean a TRDD, one file kind per commit, with the tests that pin a changed string in the same commit and the bundles rebuilt when a CLI string changes.
3. A changed CLI string is a change of output that scripts may read: list each one in the changelog.

## Acceptance

- [ ] No shipped text, CLI string or lint message calls a TRDD a card; the count by file kind is on this TRDD.
- [ ] Every test that pinned a changed string passes, each file run alone.

## Approval log

- 2026-11-18T10:55:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
