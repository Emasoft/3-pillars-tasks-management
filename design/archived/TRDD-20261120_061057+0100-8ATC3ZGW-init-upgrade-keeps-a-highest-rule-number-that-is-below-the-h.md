---
trdd-id: 8ATC3ZGW
title: init --upgrade keeps a highest-rule-number that is below the highest declared rule number
column: complete
status: archived
created: 2026-11-20T06:10:57+0100
updated: 2026-11-27T08:45:34+0100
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
implementation-commits: [279df66]
---

# init --upgrade keeps a highest-rule-number that is below the highest declared rule number

## Issue
`prrdgrep init --upgrade` returns `kept` whenever a PRRD already has a `highest-rule-number:` line (src/lib/pillar/prrd-init.ts, upgradePrrd, the UpToDate branch), even when that value is below the highest rule number the file declares. design/requirements/PRRD.md is such a file (TRDD-YYIJ5MIF). No verb raises such a record: `add` raises it only to the number it adds, `edit` only when a declaration is removed, and the PRRD is never edited by hand. So the lint finding of TRDD-YYIJ5MIF would name no repair command.
## Task
Make `init --upgrade` raise a record that is below the highest declared number to that number, in the same locked write and with the same stamps as the rest of the upgrade; a record at or above it is kept. Count the highest declared number with ONE exported helper that `add` and upgradePrrd both call (and TRDD-YYIJ5MIF's lint will call), so they cannot disagree on fenced lines. Update the init help text and the upgradePrrd comment. Tests: below (raised), equal (kept), above (kept, legal), a fenced declaration above the record, CRLF.
## Acceptance
- [x] `init --upgrade` raises a record below the highest declared number to that number and changes no rule line; a record at or above it is kept; a test pins each case.
- [x] `add` and upgradePrrd read the highest declared number through one exported helper.

## Approval log

- 2026-11-20T06:10:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T06:25:03+0100 — column → todo by main-agent@3-pillars-tasks-management. npt of TRDD-YYIJ5MIF; fix next.
- 2026-11-20T06:25:03+0100 — column → dev by main-agent@3-pillars-tasks-management. implementation dispatched by the main agent.
- 2026-11-27 — fix landed in 279df66 (prrd-init 54/54, prrd-add-edit 54/54, check:dist, typecheck, eslint clean); both acceptance boxes ticked; closed by main-agent@3-pillars-tasks-management.
- 2026-11-27T08:45:34+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fixed in 279df66.

## Design (2026-11-20, main agent)

2026-11-20 main agent: one helper, highestDeclaredNumber(lines, declarationRe, idFromMatch) in src/lib/pillar/prrd-number-record.ts, replaces the three copies of the highest-declared-number loop (the add planner and prrdRecordEdits in cli.ts, upgradePrrd in prrd-init.ts); recordRaiseEdits moves there too. Why: add, edit, init --upgrade and the lint of TRDD-YYIJ5MIF must agree on fenced lines.
upgradePrrd decides inside the insertLines plan, on the locked read. A record below the highest declared number is raised to that number: in the same write as the inserted block when prrd-version or updated: is missing, else as a one-line replacement of the record line (removeIndex at the record index). A record equal to or above the highest number is kept. UpToDate (kept, file unchanged) is thrown only when nothing is missing and the record is not below the highest number.
edit-guard.ts and edit.ts are not changed. Tests are written first and must fail on HEAD for below, fenced, CRLF and combined, and pass for equal and above. If the pre-write guard refuses the one-line replacement, the worker stops and the main session chooses the route.
