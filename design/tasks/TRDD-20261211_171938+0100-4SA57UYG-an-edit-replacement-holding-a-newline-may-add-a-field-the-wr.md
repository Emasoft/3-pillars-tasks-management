---
trdd-id: 4SA57UYG
title: an edit replacement holding a newline may add a field the write gate never sees
column: backburner
status: tasked
created: 2026-12-11T17:19:38+0100
updated: 2026-12-11T17:19:38+0100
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
approval-datetime: 2026-12-11T17:19:38+0100
---

# an edit replacement holding a newline may add a field the write gate never sees

Reported by the turn review on 2026-12-11 from reading candidateFrontmatter in src/lib/pillar/trdd-candidate.ts at HEAD, not run. A replacement holding a newline arrives as one element, so the one-line field match does not see a field on its second line. The uncommitted TRDD-DOS2IZ6H work splits elements on newlines, which should close it.

## Acceptance

- [ ] an edit whose replacement holds a newline cannot add a record-only field, held by a test seen to fail without the split

## Approval log

- 2026-12-11T17:19:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
