---
trdd-id: TW5HVWBF
title: set accepts approved true on a card that needs user approval
column: backburner
status: tasked
created: 2026-12-12T07:00:13+0100
updated: 2026-12-12T07:00:13+0100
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
approval-datetime: 2026-12-12T07:00:13+0100
---

# set accepts approved true on a card that needs user approval

Run 2026-12-12 on a scratch card (min-approval-requirement user, column proposal, written by the branch build): trddgrep set <id> approved true exited 0 and the card then carried approved: true with no approval-judge. approved is not in RECORD_ONLY_FIELDS. approvalRecordEdits (trdd-store.ts) leaves an existing approved: true standing, so a later move that names an approver would not write the real judge. Not checked: whether the released 0.2.4 does the same, and which code reads approved to skip an approval. Related: TRDD-BIARK6KN (forged approval-judge), TRDD-T35WE35V.

## Acceptance

- [ ] a test sets approved on a card needing approval and is refused
- [ ] 0.2.4 is run with the same command and the result recorded
- [ ] each reader of approved is listed and its behaviour on a forged value is stated

## Approval log

- 2026-12-12T07:00:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
