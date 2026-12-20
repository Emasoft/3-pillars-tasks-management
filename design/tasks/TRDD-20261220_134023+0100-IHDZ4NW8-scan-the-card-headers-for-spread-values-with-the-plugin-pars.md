---
trdd-id: IHDZ4NW8
title: scan the card headers for spread values with the plugin parser and not a regex
column: todo
status: tasked
created: 2026-12-20T13:40:23+0100
updated: 2026-12-20T13:42:30+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-20T13:40:23+0100
---

# scan the card headers for spread values with the plugin parser and not a regex

Follow-up of TRDD-0LA53WLW, which was closed on a text scan: 0 matches of two multiline regexes over the files in design/tasks, design/archived and design/proposals (707 TRDD files counted by a separate find, not walked by the grep). Not covered: quoted keys, CRLF line ends, a ---- closer, flow lists over several lines, LOCAL and USER corpora; the positive control held one simple shape. Owed: the same question answered with the plugin parser (a trddgrep lint rule or a saved script) and a control per spelling. Also owed: the notes of the archived TRDD-FCWIA0YM and TRDD-H6NBCYPL still say probed where the first probe never reached its scenario; the real results are on TRDD-0LA53WLW.

## Approval log

- 2026-12-20T13:40:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:42:25+0100 — column → design by main-agent@3-pillars-tasks-management. owes the parser-based scan.
- 2026-12-20T13:42:30+0100 — column → todo by main-agent@3-pillars-tasks-management. no design needed, a scan card.
