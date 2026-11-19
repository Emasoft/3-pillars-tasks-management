---
trdd-id: DHFJ9WSD
title: ORDER-NPT-VIOLATED flags an npt child that the completion gate already treats as closed
column: todo
status: tasked
created: 2026-11-19T13:37:37+0100
updated: 2026-11-19T13:37:37+0100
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
approval-datetime: 2026-11-19T13:37:37+0100
---

# ORDER-NPT-VIOLATED flags an npt child that the completion gate already treats as closed

## Issue
Reproduced on 2026-11-19 in a scratch corpus with this repo build, for TRDD-3ADY4QB5 (report reports_dev/sonnet-worker/20261119_133512+0100-3ady-repro.md, gitignored). The move gate (completionGateRefusal in src/lib/trdd-store.ts, through openFlockChildren in src/lib/trdd-graph.ts about lines 404-422) treats an npt child as closed when the child is archived or terminal-done, or when it is the recorded successor of the parent (superseded-by on the parent, supersedes on the child). ORDER-NPT-VIOLATED (src/lib/trdd-doctor.ts, about lines 1451-1469) counts an npt as open whenever its column is not in TERMINAL_DONE, and reads neither the zone nor the successor fields. So after `move <child> cancelled` (the child goes to design/archived/) the gate lets the parent `move complete`, and lint then reports ERROR ORDER-NPT-VIOLATED on the archived parent, which no verb can clear. The same happens with a recorded successor.

## Task
Make ORDER-NPT-VIOLATED decide whether an npt is open with the same predicate the completion gate uses, so lint never reports an npt that the gate accepted as closed. One predicate, both callers.

## Acceptance
- [ ] ORDER-NPT-VIOLATED and the completion gate share one predicate for an open npt.
- [ ] A parent past dev whose npt child is cancelled and archived gets no ORDER-NPT-VIOLATED; a parent past dev whose npt child is in todo still gets it.
- [ ] A parent whose npt child is its recorded successor gets no ORDER-NPT-VIOLATED.
- [ ] One test per case, each failing on the code before the fix where the behaviour changes.

## Approval log

- 2026-11-19T13:37:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
