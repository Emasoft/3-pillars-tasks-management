---
trdd-id: 1GCB15D1
title: prrdgrep add does not raise highest-rule-number
column: dev
status: tasked
created: 2026-11-19T04:20:11+0100
updated: 2026-11-19T05:11:43+0100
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
approval-datetime: 2026-11-19T04:20:11+0100
---

# prrdgrep add does not raise highest-rule-number

## Issue
Seen 2026-11-19 in this repo's own PRRD after commit 6e65c77: `highest-rule-number: 0` beside 62 golden rules G1-G62. `add` numbers one past max(declared, record) but never raises the record; only an `edit` that removes a rule raises it (b0a5cdd). So the rules text shipped in ceb9577, "The frontmatter line `highest-rule-number: <n>` keeps the highest number ever declared", is false whenever rules were added since the last removal, and a rule deleted by hand in an editor can free its number.
## Task
Make `prrdgrep add` raise `highest-rule-number` to the new rule's number in the same locked write that inserts the rule (when the PRRD has the record line; a PRRD without it keeps today's behaviour). Then the record really is the highest number ever declared, and the rules text and help need no change except dropping the hand-deletion limit.
## Acceptance
- [ ] After `add` on a PRRD with the record, the record equals the new rule's number, in one write (the lock and pre-write guard unchanged).
- [ ] A rule deleted by hand after `add` cannot have its number handed out again.
- [ ] The hand-deletion limit sentence is removed from rules/prrd-design-rules.md and rules/references/prrd-design-rules-full.md.

## Approval log

- 2026-11-19T04:20:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T05:11:43+0100 — column → dev by main-agent@3-pillars-tasks-management.
