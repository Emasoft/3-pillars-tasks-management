---
trdd-id: MJ7785OM
title: Edit lets a one line list item become multi line
column: complete
status: archived
created: 2026-12-18T13:06:45+0100
updated: 2026-12-20T13:29:30+0100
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
approval-datetime: 2026-12-18T13:06:45+0100
---

# Edit lets a one line list item become multi line

Code review of BIARK6KN 2026-12-18, report in reports_dev/code-reviewer. Observed with exit code 0. The list rule of the line shape check accepts a nested continuation under a list item.

## Acceptance

- [x] edit refuses to fold a continuation line into an existing list item of a header, held by a test (box added 2026-12-20 by the main agent; the card had none and was filed from a review of an earlier build)

## Notes

- 2026-12-20 not reproducible on the branch build, so the card is closed as already fixed by the BIARK6KN guard. Scratch probes on a header with a list item: adding a nested key under the item exit 2 (header unreadable); folding a plain continuation line into the item exit 2 (value spread over several lines); adding another list item exit 0 (legitimate). The refusal is pinned by biark-header-guard 'edit mode control' test (35/35 at HEAD, run 2026-12-20). Not run: the released 0.2.4 build.

## Approval log

- 2026-12-18T13:06:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:29:30+0100 — COMPLETE by main-agent@3-pillars-tasks-management. not reproducible on branch; refusal pinned by existing test.
