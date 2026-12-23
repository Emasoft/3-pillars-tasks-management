---
trdd-id: 6H32O484
title: trddgrep help shows --expect-blank without the --replace '' it also needs
column: complete
status: archived
created: 2026-11-29T11:56:43+0100
updated: 2026-12-03T01:12:22+0100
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
approval-datetime: 2026-11-29T11:56:43+0100
implementation-commits: [2fad752]
---

# trddgrep help shows --expect-blank without the --replace '' it also needs

## Issue
Emasoft/3-pillars-tasks-management#31. trddgrep help documents --expect-blank as taking no value, after the edit's --at-line, with --allow-empty-replace on the same edit. That form is refused: `edit <ID> --at-line N --expect-blank --allow-empty-replace` exits 2 with "--allow-empty-replace must follow the --replace of the edit it applies to". The form `--at-line N --expect-blank --replace '' --allow-empty-replace` works.

## Acceptance
- [x] Either the help shows the full working form, or --expect-blank implies the empty replacement so the documented form works; a test pins the chosen behaviour.
- [x] Issue #31 is answered and closed when the fix ships.

## Approval log

- 2026-11-29T11:56:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T11:56:51+0100 — column → todo by main-agent@3-pillars-tasks-management. open issue #31 had no card; standalone project, main agent approves.
2026-12-03 — issue #31 answered and closed on GitHub after the documented form was verified on a scratch corpus (exit 0, blank line removed); the fix is 2fad752. Box 2 ticked by main-agent@3-pillars-tasks-management.
- 2026-12-03T01:12:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix verified against the issue reproducer; issue closed.
