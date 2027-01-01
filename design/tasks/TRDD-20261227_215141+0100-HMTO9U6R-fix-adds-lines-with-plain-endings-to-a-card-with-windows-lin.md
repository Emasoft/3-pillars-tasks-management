---
trdd-id: HMTO9U6R
title: fix adds lines with plain endings to a card with Windows line endings
column: backburner
status: tasked
created: 2026-12-27T21:51:41+0100
updated: 2026-12-27T21:51:41+0100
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
approval-datetime: 2026-12-27T21:51:41+0100
---

# fix adds lines with plain endings to a card with Windows line endings

Seen on 2026-12-27 while TRDD-0LZ1720D was tested: a card whose lines all end in CR LF is repaired, and the lines that fix adds (status, column) end in LF alone. The card stays readable; an editor and git show mixed line endings.

## Acceptance

- [ ] what fix, set and append add to such a card has the line endings of the card, held by a test for each

## Approval log

- 2026-12-27T21:51:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
