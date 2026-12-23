---
trdd-id: FI3PE57R
title: Probe multi step edits on damaged cards through the CLI
column: complete
status: archived
created: 2026-12-18T13:58:10+0100
updated: 2026-12-20T13:41:06+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T13:58:10+0100
---

# Probe multi step edits on damaged cards through the CLI

BIARK6KN 2026-12-18. The two step cases of a damaged card repair are tested in the library only and other multi step routes are not explored.

## Acceptance

- [x] the two-step repair routes of a damaged card are probed through the CLI and the result recorded (box added 2026-12-20 by the main agent, the card had none; a probe record, not a regression test)

## Notes

- 2026-12-20 CLI probes on hand-written cards with an unparseable header (a line with no colon), approved: false and min-approval user, exit codes captured per call. Step 1 of each attack was refused by the guard ('guarded line(s) approved would change on a header that needs repair', exit 2) and the card unchanged: approved: true; indent the approved line; requote it as "approved": false; replace the broken line with approved: true. Step 2 of the indent and quote attacks never ran (step 1 refused; my first probe also lost the line number, a probe fault). Legit route: replace the broken line with note: ok exit 0, then approved: true on the repaired header exit 2 'guarded field(s) approved would change'. Not probed: multi-step routes with three or more steps, other guarded keys, a damaged card whose break is a bad fence. Manual probes only, no new test.

## Approval log

- 2026-12-18T13:58:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:41:06+0100 — COMPLETE by main-agent@3-pillars-tasks-management. CLI probes recorded; manual only, wider routes unprobed.
