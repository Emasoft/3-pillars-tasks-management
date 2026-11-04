---
trdd-id: E5TV4T47
title: Freeze the trddgrep machine contracts the janitor consumes
column: backburner
status: tasked
created: 2026-11-04T11:09:15+0100
updated: 2026-11-04T11:23:09+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T11:09:15+0100
parent-trdd: 53GAE0MO
---

# Freeze the trddgrep machine contracts the janitor consumes

## Done when

- [x] 1. trddgrep, prrdgrep and specgrep --version print exactly 3-pillars-tasks-management <version> and exit 0, the version embedded at build time from .claude-plugin/plugin.json
- [x] 2. trddgrep --porcelain with no pattern prints one TAB row per card (path, id, column, zone, title), no ANSI, column order pinned by a test
- [x] 3. trddgrep show <id> --json prints one JSON object with a pinned key set (id, path, column, zone, title, frontmatter, blocked-by, npt, eht, implementation-commits, state)
- [x] 4. unknown frontmatter keys (ticket-*) survive set and move byte-for-byte; move proposal to planned moves the file to design/tasks/, proposal to refused keeps it in design/proposals/
- [x] 5. the author tokens that move --approver and new --author user write are recorded and pinned by a test
- [x] 6. measured: which LOCAL corpus trddgrep reads from a linked git worktree (the worktree own or the main checkout), with evidence
- [x] 7. the board sort comment says ties keep the order the cards arrive in (walk or index)

## Approval log

- 2026-11-04T11:09:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
