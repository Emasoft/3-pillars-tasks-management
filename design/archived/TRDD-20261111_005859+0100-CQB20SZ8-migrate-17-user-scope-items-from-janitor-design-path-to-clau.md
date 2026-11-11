---
trdd-id: CQB20SZ8
title: migrate 17 USER-scope items from janitor design path to ~/.claude/3-pillars/design/
column: complete
status: archived
created: 2026-11-11T00:58:59+0100
updated: 2026-11-11T01:10:12+0100
current-owner: user
created-by: user
task-type: infra
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-11T00:58:59+0100
parent-trdd: QOTJU5XU
---

# migrate 17 USER-scope items from janitor design path to ~/.claude/3-pillars/design/

## Approval log

- 2026-11-11T00:58:59+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-11T00:59:12+0100 — column → todo. unblocks F191UWCD (user-design-root.ts rung b removal)
- 2026-11-11T01:10:12+0100 — COMPLETE by user. 17 items moved byte-identical (6 tasks, 4 archived, 7 specs), index-verify --repair clean (10 records, 1 edge), trddgrep sees all 10 cards at new path.

## Done when

- [x] move 6 tasks, 4 archived, 7 specs from ~/.claude/plugins/data/ai-maestro-janitor-ai-maestro-plugins/design/ to ~/.claude/3-pillars/design/ preserving tasks/, archived/, specs/ structure
- [x] run trddgrep index-verify --repair after the move
- [x] verify trddgrep sees all 17 items at the new path
