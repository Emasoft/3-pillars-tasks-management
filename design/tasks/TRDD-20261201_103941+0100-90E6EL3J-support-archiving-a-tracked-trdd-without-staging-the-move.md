---
trdd-id: 90E6EL3J
title: Support archiving a tracked TRDD without staging the move
column: backburner
status: tasked
created: 2026-12-01T10:39:41+0100
updated: 2026-12-01T10:39:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-01T10:39:41+0100
relevant-rules: [2.1]
---

# Support archiving a tracked TRDD without staging the move

## Task
GitHub issue #44: https://github.com/Emasoft/3-pillars-tasks-management/issues/44
Add an opt-in archive mode that changes the card and its location without staging either path. Workers can then perform the guarded filesystem transition and hand staging to the main agent. Preserve portability under PRRD G2.1 and keep the default behavior unchanged.

## Acceptance
- [ ] The explicit opt-in works for both archive entry points and is refused where it does not apply. The default still stages a tracked archive as before.
- [ ] Existing approval, checklist, lifecycle and path guards remain in force. A refused transition does not modify the source or destination. Filesystem failures follow the existing recovery contract without overwriting an unrelated destination.
- [ ] Focused scratch-repository checks show that pre-existing staged entries and the index bytes remain unchanged on opted-in success and failure. Compare the saved card and paths on success, and check the default staging behavior separately.
- [ ] Document how the responsible caller reviews and stages the named old and new paths after verification.

## Approval log

- 2026-12-01T10:39:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
