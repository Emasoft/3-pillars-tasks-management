---
trdd-id: 8ATC3ZGW
title: init --upgrade keeps a highest-rule-number that is below the highest declared rule number
column: dev
status: tasked
created: 2026-11-20T06:10:57+0100
updated: 2026-11-20T06:25:03+0100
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
approval-datetime: 2026-11-20T06:10:57+0100
derived: true
derived-kind: npt
parent-trdd: YYIJ5MIF
---

# init --upgrade keeps a highest-rule-number that is below the highest declared rule number

## Issue
`prrdgrep init --upgrade` returns `kept` whenever a PRRD already has a `highest-rule-number:` line (src/lib/pillar/prrd-init.ts, upgradePrrd, the UpToDate branch), even when that value is below the highest rule number the file declares. design/requirements/PRRD.md is such a file (TRDD-YYIJ5MIF). No verb raises such a record: `add` raises it only to the number it adds, `edit` only when a declaration is removed, and the PRRD is never edited by hand. So the lint finding of TRDD-YYIJ5MIF would name no repair command.
## Task
Make `init --upgrade` raise a record that is below the highest declared number to that number, in the same locked write and with the same stamps as the rest of the upgrade; a record at or above it is kept. Count the highest declared number with ONE exported helper that `add` and upgradePrrd both call (and TRDD-YYIJ5MIF's lint will call), so they cannot disagree on fenced lines. Update the init help text and the upgradePrrd comment. Tests: below (raised), equal (kept), above (kept, legal), a fenced declaration above the record, CRLF.
## Acceptance
- [ ] `init --upgrade` raises a record below the highest declared number to that number and changes no rule line; a record at or above it is kept; a test pins each case.
- [ ] `add` and upgradePrrd read the highest declared number through one exported helper.

## Approval log

- 2026-11-20T06:10:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T06:25:03+0100 — column → todo by main-agent@3-pillars-tasks-management. npt of TRDD-YYIJ5MIF; fix next.
- 2026-11-20T06:25:03+0100 — column → dev by main-agent@3-pillars-tasks-management. implementation dispatched by the main agent.
