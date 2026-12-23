---
trdd-id: D0R82LRP
title: the pillar CLIs must enforce USER-scope group membership on read and write
column: backburner
status: tasked
created: 2026-11-29T08:15:10+0100
updated: 2026-12-03T11:56:35+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T08:15:10+0100
---

# the pillar CLIs must enforce USER-scope group membership on read and write

From GitHub issue #21 (https://github.com/Emasoft/3-pillars-tasks-management/issues/21); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: overlaps TRDD-BKF4CA49 on what identifies the caller; see also TRDD-MITBU1HN (groups board) and TRDD-QWPRF6EA.

## Notes

2026-12-03 - main-agent@3-pillars-tasks-management: design read, no code written. The directive splits cleanly: (a) USER-scope group folders are created and managed only inside the ai-maestro harness; (b) enforcement is tool-level refusal in the pillar CLIs plus harness-installed hooks; (c) outside the harness neither exists, so there is only a rule. What (a) and (b) need here: a caller identity the agent cannot forge (an env var is defeated in one line, even inside the harness), an authoritative group-membership lookup, enforcement on read as well as write, and board enumeration control (a board listing non-member groups leaks membership and titles). The harness half belongs to ai-maestro; this repo can only ship the CLI half and the rules. Awaiting the owner on: which of 'refused' or 'non-enumerable' rule 5 means, and what identifies the caller (issue #21 open questions 1 and 4).
