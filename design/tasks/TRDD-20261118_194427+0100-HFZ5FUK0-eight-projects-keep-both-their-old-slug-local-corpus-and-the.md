---
trdd-id: HFZ5FUK0
title: eight projects keep both their old slug LOCAL corpus and the in-tree LOCAL corpus so their cards count twice
column: backburner
status: tasked
created: 2026-11-18T19:44:27+0100
updated: 2026-11-18T19:44:27+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T19:44:27+0100
---

# eight projects keep both their old slug LOCAL corpus and the in-tree LOCAL corpus so their cards count twice

## Issue
The host-wide discovery of TRDD-03LAU6AB (2026-11-18) found 21 trdd-ids on two cards each, 50 cards in all. In every case the two corpora are the same project's old slug LOCAL dir (`~/.claude/projects/<slug>/design`) and its in-tree LOCAL dir (`<project>/.claude/local/design`), from 8 projects: the move of LOCAL cards in-tree left the old dir in place. Device-and-inode dedupe keeps both because they are different folders. Any host-wide view (the planned kanbangrep `--all`, the kanban mod) then shows those cards twice. Inferred from paths and ids; the card pairs were not opened and compared.
## Task
Compare each pair (same bytes, or diverged?). Then decide with the USER: archive the old slug copies (they live in other projects' folders, so the USER decides), or have discovery prefer the in-tree corpus when both exist for one project (cards K35 and K39). Record the decision verbatim.
## Acceptance
- [ ] Each of the 8 pairs is classified (identical or diverged), and the USER's decision is recorded and applied.

## Approval log

- 2026-11-18T19:44:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
