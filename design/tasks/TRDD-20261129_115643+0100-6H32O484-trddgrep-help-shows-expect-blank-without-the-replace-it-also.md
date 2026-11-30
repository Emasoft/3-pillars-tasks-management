---
trdd-id: 6H32O484
title: trddgrep help shows --expect-blank without the --replace '' it also needs
column: todo
status: tasked
created: 2026-11-29T11:56:43+0100
updated: 2026-11-30T13:42:01+0100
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
- [ ] Issue #31 is answered and closed when the fix ships.

## Approval log

- 2026-11-29T11:56:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T11:56:51+0100 — column → todo by main-agent@3-pillars-tasks-management. open issue #31 had no card; standalone project, main agent approves.
