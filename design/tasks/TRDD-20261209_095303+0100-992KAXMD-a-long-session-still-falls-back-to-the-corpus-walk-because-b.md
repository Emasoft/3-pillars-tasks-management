---
trdd-id: 992KAXMD
title: a long session still falls back to the corpus walk because better-sqlite3 is reported missing
column: backburner
status: tasked
created: 2026-12-09T09:53:03+0100
updated: 2026-12-09T09:53:03+0100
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
approval-datetime: 2026-12-09T09:53:03+0100
---

# a long session still falls back to the corpus walk because better-sqlite3 is reported missing

Tracks GitHub issue 56 (Emasoft/3-pillars-tasks-management), opened 2026-12-07 by the Overseer main agent, a recurrence report of closed issue 38. Reported on the 0.2.4 cache copy, Node 26.13.1, macOS: trddgrep prints that better-sqlite3 is unavailable in the plugin data folder and falls back to the corpus walk; results are correct, only slower and noisy. Related cards: TRDD-XIVKGKWM (complete, replace better-sqlite3 with the built-in node sqlite module), TRDD-7HNFGD8A (the setup mod removes the leftovers), TRDD-UCPMCQ7J (repeat of the missing-dependency warning), TRDD-WSJZJBMS. Main agent check 2026-12-09: src/lib/pillar/sqlite-loader.ts still contains better-sqlite3 text in 6 places; whether that is only a legacy message or a live code path is NOT yet read. Acceptance: confirm by reading sqlite-loader.ts and by running the released build that the index opens through node:sqlite on Node 22 to 26 with no better-sqlite3 in the data folder; if the reporter ran an older release, say so on the issue. Close issue 56 only after that evidence and a push.

## Approval log

- 2026-12-09T09:53:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
