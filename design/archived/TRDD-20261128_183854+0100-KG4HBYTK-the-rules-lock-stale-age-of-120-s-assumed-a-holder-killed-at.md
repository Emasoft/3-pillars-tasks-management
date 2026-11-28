---
trdd-id: KG4HBYTK
title: The rules lock stale age of 120 s assumed a holder killed at 20 s, but the setup mod holds it under a live session pid
column: complete
status: archived
created: 2026-11-28T18:38:54+0100
updated: 2026-11-28T20:10:51+0100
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
approval-datetime: 2026-11-28T18:38:54+0100
implementation-commits: [6aa416a]
---

# The rules lock stale age of 120 s assumed a holder killed at 20 s, but the setup mod holds it under a live session pid

Found 2026-11-28 in the 5d review of TRDD-P0F9IGRW. RULES_LOCK_STALE_MS (120 s, from install-rules.mjs) was 6x the 20 s timeout of the SessionStart hook. The setup mod now holds the lock with CLAUDE_PID, alive for the whole session, so a shims-and-rules run longer than 120 s (a slow disk, a host held by a hook) could have its lock broken as stale by another session while it still writes. Live runs finish in seconds. Measure the worst case, then either keep 120 s with that evidence in the comment, or refresh the lock's startedAt while a run holds it.

## Approval log

- 2026-11-28T18:38:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28T20:10:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in 6aa416a; typecheck:hooks 0, plugin-setup-scripts 39/39, plugin-setup-config 13/13, hooks kit 519 pass 0 fail, run by the main agent on the final tree.

## Acceptance

- [x] The rules lock's 120 s stale limit under a live holder is decided on measured lock spans and the decision is written at RULES_LOCK_STALE_MS.
