---
trdd-id: B6C5M2GZ
title: A refused repair in the library batch fix returns no failure status
column: complete
status: archived
created: 2026-12-18T12:01:46+0100
updated: 2026-12-20T13:22:25+0100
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
approval-datetime: 2026-12-18T12:01:46+0100
---

# A refused repair in the library batch fix returns no failure status

Found 2026-12-18 during BIARK6KN (fc7f697). fixCorpus without onRefused only logs a header-guard refusal to stderr and continues, so a library caller cannot tell a card was skipped. The one caller in src (trddgrep fix for one card) passes onRefused and exits 2.

## Acceptance

- [x] fixCorpus with no onRefused returns a row with a refused reason for a skipped card, held by a test (box added 2026-12-20 by the main agent)

## Notes

- 2026-12-20 fixed: FixResult gets an optional refused field; fixCorpus pushes a row (changes empty, refused set) when no onRefused is passed. The CLI passes onRefused, so its behaviour is unchanged. Test added to biark-header-guard (35/35); write-verbs-parse-error 107/107; build, check:bundles, typecheck exit 0. Red-on-old-code NOT shown: the test bundles src, and the old code pushed no row by reading, not by a run.

## Approval log

- 2026-12-18T12:01:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T12:04:16+0100 — column → todo. shortcoming found for the active goal, ready to work.
- 2026-12-20T13:22:25+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fixed and tested; red on old code not shown, disclosed.
