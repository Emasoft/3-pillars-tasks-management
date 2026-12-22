---
trdd-id: DFRD0KKH
title: append --create leaves no blank line before the Approval log
column: complete
status: archived
created: 2026-12-07T04:43:16+0100
updated: 2026-12-23T00:54:36+0100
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
approval-datetime: 2026-12-07T04:43:16+0100
---

# append --create leaves no blank line before the Approval log

Met 2026-12-07 on TRDD-E2Z2NEYY with the working-branch copy: append E2Z2NEYY Notes with --create put the new section before the Approval log, and the heading of the log followed the new line with no blank line between.

## Acceptance

- [x] a section made by append --create is followed by one blank line; a test holds it

## Notes

- 2026-12-09 main agent: GitHub issue 54 (Emasoft/3-pillars-tasks-management) tracks this card; close the issue after a push that carries the fix.
- 2026-12-09 main agent: fixed in commit cf8458d (appendToSection, src/lib/trdd-store.ts:599, bundle rebuilt). Test tests/trdd-append-create-blank-line.test.mjs: red on the old source, green now. Not covered: a card with no blank line above its Approval log still gets the new heading glued to the previous text. Issue 54 closes after a push the owner approves.
- 2026-12-23 main agent: verified on the current build: append --create on a scratch card with a blank line above its Approval log, and on one without, leaves one blank line on both sides of the new section; a second append keeps it. tests/trdd-append-create-blank-line.test.mjs: 5 of 5 pass. The gap named on 2026-12-09 is closed by TRDD-3ZLALZFV. GitHub issue 54 is still open: it is closed when the release that carries the fix is installed (TRDD-KBT7IQCT).

## Approval log

- 2026-12-07T04:43:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-09T11:20:08+0100 — column → testing. fix committed in cf8458d, waiting for the owner-approved push that closes issue 54.
- 2026-12-23T00:54:33+0100 — column → ai_review. tests pass and both cases were run on the current build.
- 2026-12-23T00:54:36+0100 — COMPLETE by main-agent@3-pillars-tasks-management. reviewed the change and its tests; the box holds.
