---
trdd-id: 3LAZBIQV
title: the derived-flag refusal message says the finding could never be repaired although a claim removal clears it
column: backburner
status: tasked
created: 2026-12-10T18:33:28+0100
updated: 2026-12-10T18:33:28+0100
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
approval-datetime: 2026-12-10T18:33:28+0100
---

# the derived-flag refusal message says the finding could never be repaired although a claim removal clears it

Found 2026-12-10 after TRDD-7V7UDHSD. The message of derivedFlagGateRefusal in src/lib/trdd-store.ts (line 1658) says DERIVED-FLAG-MISSING could never be repaired afterwards. That overstates it: while the claiming card is open, removing its claim clears the finding, and a second claim also clears it. Reword the message and its doc comment, rebuild, keep the single test file green.

## Approval log

- 2026-12-10T18:33:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
