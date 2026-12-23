---
trdd-id: 4SA57UYG
title: an edit replacement holding a newline may add a field the write gate never sees
column: complete
status: archived
created: 2026-12-11T17:19:38+0100
updated: 2026-12-23T20:33:05+0100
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

- [x] an edit whose replacement holds a newline cannot add a record-only field, held by a test seen to fail without the split

## Notes

- 2026-12-23: candidateFrontmatter splits each replacement at its line ends. A test calls it directly; in a temporary bundle with the split taken out the second line was not seen. The command itself also refuses through the header guard, on 0.2.4 and on this branch. The same test holds CR LF headers, which the line gate read as empty until today.

## Approval log

- 2026-12-11T17:19:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:33:05+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
