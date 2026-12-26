---
trdd-id: UF83H9QG
title: trddgrep's language fence error quotes a CR-only card's whole frontmatter as if it were the first line
column: complete
status: archived
created: 2026-11-18T20:22:34+0100
updated: 2026-12-26T09:16:21+0100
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
approval-datetime: 2026-11-18T20:22:34+0100
implementation-commits: [cc66ec1e]
---

# trddgrep's language fence error quotes a CR-only card's whole frontmatter as if it were the first line

## Issue
On a card file whose line ends are bare CR, trddgrep's refusal "frontmatter fence names a language" quotes every frontmatter field run together, then ` — <file>`. Seen in the oracle's answers on the K01 mutation set (TRDD-DO90L9NE, worker report `reports_dev/sonnet-worker/20261118_201921+0100-DO90L9NE-mutations.md`, 2026-11-18). Cause, read by the main session in `refuseLanguageFence` (`src/lib/gray-matter-nocache.ts` 106-117): the end of line 1 is found with `/\r?\n/`, so a bare CR is not a line end and `rest` becomes the whole rest of the file; the strip of control characters (`UNPRINTABLE`, line 99) then removes the CRs, which runs the fields together. The message is misleading (the card names no language; its line ends are wrong) and can print a long run of card text.
## Task
Read the fence check; decide whether a CR-only opener gets its own message ("line ends are bare CR") and whether the quoted text is capped. Change trddgrep, and keep the kanbangrep parse layer's message in step (plan E3).
## Acceptance
- [x] A CR-only card gives a message that names the line-end problem and quotes at most a short excerpt, with a test.

## Notes

- 2026-12-26: the message names the bare CR line ends and quotes at most 40 characters.

## Approval log

- 2026-11-18T20:22:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:16:21+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
