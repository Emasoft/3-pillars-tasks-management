---
trdd-id: Y033P6CY
title: validate raises DERIVED-FLAG-MISSING on an archived card that no verb may repair
column: backburner
status: tasked
created: 2026-12-09T09:53:16+0100
updated: 2026-12-09T09:53:16+0100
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
approval-datetime: 2026-12-09T09:53:16+0100
---

# validate raises DERIVED-FLAG-MISSING on an archived card that no verb may repair

Tracks GitHub issue 48 (Emasoft/3-pillars-tasks-management), opened 2026-12-06 by the Overseer main agent. Reported end state: card A (archived, complete) lists card B in eht; card B (archived, complete) lacks derived true; validate exits 1 with ERROR DERIVED-FLAG-MISSING on B; fix reports nothing to repair and set refuses because archived cards are immutable (TRDD-MQE5D28T D8). The write gate stays red for good. Options in the issue: (a) refuse the move to an archived column while the finding is open, (b) let fix add the mechanical derived true to an archived card, (c) do not raise the finding on an archived card. The reporter did not reproduce the path that made the corpus; the rule may predate the archive guard. Not yet reproduced by the main agent. The immutability rule is the owner contract, so option (b) needs the owner. Acceptance: pick an option with the owner, hold it with a single test file on a scratch corpus, and keep validate usable as a clean or dirty gate. Close issue 48 after a push.

## Approval log

- 2026-12-09T09:53:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
