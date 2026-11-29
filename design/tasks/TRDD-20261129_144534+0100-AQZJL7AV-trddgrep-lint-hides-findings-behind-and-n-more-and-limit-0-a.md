---
trdd-id: AQZJL7AV
title: trddgrep lint hides findings behind and N more and --limit 0 and --porcelain do not show them
column: todo
status: tasked
created: 2026-11-29T14:45:34+0100
updated: 2026-11-29T14:45:34+0100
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
approval-datetime: 2026-11-29T14:45:34+0100
---

# trddgrep lint hides findings behind and N more and --limit 0 and --porcelain do not show them

GitHub issue Emasoft/3-pillars-tasks-management#35, filed 2026-11-29 by the claude-auto-allow session. trddgrep lint prints at most 6 entries under a rule and ends with "… and N more"; neither --limit 0 nor --porcelain shows the hidden entries. The reporter ran the trddgrep on PATH, which may be the older ai-maestro launcher in ~/.local/bin (ai-maestro#191), not this repo build. First step: reproduce with this repo bin/trddgrep on a scratch corpus where one rule has 8 findings; if it does not reproduce, answer the issue with that and close the card as not reproducible here. Also seen by the reporter: each card printed twice under one rule, and trddgrep --version refused.

## Approval log

- 2026-11-29T14:45:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
