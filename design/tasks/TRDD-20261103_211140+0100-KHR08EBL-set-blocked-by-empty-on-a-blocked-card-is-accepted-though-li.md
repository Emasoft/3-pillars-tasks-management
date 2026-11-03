---
trdd-id: KHR08EBL
title: set blocked-by empty on a blocked card is accepted though lint flags it
column: todo
status: tasked
created: 2026-11-03T21:11:40+0100
updated: 2026-11-03T21:11:40+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:40+0100
---

# set blocked-by empty on a blocked card is accepted though lint flags it

src/lib/trdd-edit-guard.ts:253 refuses an empty blocked-by only when column is in the same edit, so `set <id> blocked-by ""` on a `column: blocked` card exits 0 and lint then reports BLOCKED-WITHOUT-BLOCKER, which fix cannot repair (CLI-proved).

## Done when
- [ ] that set is refused with a message naming `move <id> <col> --clear-blocker`
- [ ] a test with a neuter
- [ ] the ai-maestro server copy checked for the same gate and the result recorded

## Approval log

- 2026-11-03T21:11:40+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
