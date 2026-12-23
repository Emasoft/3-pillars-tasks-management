---
trdd-id: CY4QWRLD
title: index-verify cannot prune missing registry entries
column: complete
status: archived
created: 2026-12-03T03:17:47+0100
updated: 2026-12-03T07:24:20+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-03T03:17:47+0100
implementation-commits: [5f6701a]
---

# index-verify cannot prune missing registry entries

## Approval log

- 2026-12-03T03:17:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T03:17:57+0100 — column → todo. self-mandate: issue #40 triaged
- 2026-12-03T03:18:01+0100 — column → todo. self-mandate: issue #40 triaged
- 2026-12-03T07:24:20+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix committed, tests pass, issue closed.

## Done when

GitHub issue #40: the user registry at ~/.claude/3-pillars/corpora.json accumulated 15 '3p-sqlite-pkg-*' entries under the macOS temp root (made by old runs of tests/sqlite-data-dir.test.mjs with a fake HOME), all marked missing, and no verb can remove them. observeCorpus marks a vanished corpus missing and never deletes it.
- [x] index-verify --prune deletes every registry entry marked missing whose root is still absent, prints one line naming how many were pruned, and leaves present or unmarked entries untouched; an entry whose root returned is cleared, not pruned
- [x] A registry entry under a temp root is pruned even when unmarked, since it is never a host corpus; tests cover prune, keep and the temp-root case; help names --prune
