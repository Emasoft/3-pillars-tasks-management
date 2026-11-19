---
trdd-id: EC1W6B06
title: decide whether prrdgrep add and edit bump the PRRD updated stamp
column: superseded
status: archived
created: 2026-11-19T06:15:28+0100
updated: 2026-11-19T20:03:26+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T06:15:28+0100
superseded-by: [4ITW1FQL]
---

# decide whether prrdgrep add and edit bump the PRRD updated stamp

## Issue
design/requirements/PRRD.md frontmatter `updated: 2026-11-18T13:57:43+0100` was not changed by the 62 adds of commit 6e65c77. Whether `add` and `edit` should bump it is not established. Split out of TRDD-7CYLO416 (its box 3), on the main session's order.
## Task
Decide from the PRRD rules text (rules/prrd-design-rules.md and rules/references/prrd-design-rules-full.md) and the code whether `add` and `edit` must bump the frontmatter `updated:`. If yes, they do it in the same locked write; write the decision into the rules text and pin it with a test.
## Acceptance
- [ ] Decision recorded.
- [ ] Rules text says it.
- [ ] A test pins it.

## Approval log

- 2026-11-19T06:15:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T20:03:26+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. same question as TRDD-4ITW1FQL (updated half); decided there by the main agent 2026-11-19: the tool bumps both stamps on every write.
