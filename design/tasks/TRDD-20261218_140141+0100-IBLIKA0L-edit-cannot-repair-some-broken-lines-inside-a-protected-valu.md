---
trdd-id: IBLIKA0L
title: Edit cannot repair some broken lines inside a protected value of a damaged card
column: todo
status: tasked
created: 2026-12-18T14:01:41+0100
updated: 2026-12-18T15:15:17+0100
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
approval-datetime: 2026-12-18T14:01:41+0100
---

# Edit cannot repair some broken lines inside a protected value of a damaged card

BIARK6KN 2026-12-18, limits of the value row freeze, read against valueRows in the uncommitted guard and not reproduced. On a damaged card edit still refuses to repair a broken line that is indented or a list item inside a protected value, any line of a protected value whose key line does not parse alone, and a stray line between the rows of a protected block scalar (| or >), because replacing it leaves a new blank line. A column 0 stray line that is not a list item, between the rows of a block list, is not a limit (read from the code, not run).

## Notes

Consequence: verb mode refuses an unreadable card and edit refuses these repairs, and agents may not hand edit a card. So no permitted agent tool repairs such a card; the owner repairs it or allows an exception.
Reproduced on HEAD 2026-12-18, a fourth limit. A stray line between the lines of a multi line plain value can be replaced, but closing the next broken line is then refused (approval-judge would change).
Reproduced 2026-12-18. After a protected | or > block that is the last entry but one, replacing the last broken line with a comment or removing it is refused (the value's final line break is lost by the guard's reading). Workaround: repair that line in place as a key.

## Approval log

- 2026-12-18T14:01:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
