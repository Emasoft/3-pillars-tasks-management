---
trdd-id: OHGMJD2R
title: reported, not reproduced - set may accept some Unicode line terminators and DEL in a value, past the gate
column: backburner
status: tasked
created: 2026-12-12T19:19:46+0100
updated: 2026-12-12T19:28:53+0100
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
approval-datetime: 2026-12-12T19:19:46+0100
---

# set accepts some Unicode line terminators and DEL in a value, past the gate

Reported by the design reviewer of TRDD-BIARK6KN, NOT reproduced by me yet. The one-line guard in setTrddField checks only C0 controls, and the write gate's line view drops lines that end in certain Unicode line terminators, so a record-only field can be written past the gate; a DEL in a title makes the header unparseable and hides the card. Detail stays out of this card: design_dev/BIARK6KN, sink-validator-review report. Fix belongs to the sink-validator phase of BIARK6KN (one shared character class, checks before any move).

## Acceptance

- [ ] I reproduced it on a scratch card under /tmp before the fix is built
- [ ] set refuses these characters in field names and values, and the card is byte-identical
- [ ] a test fails on HEAD and passes after

## Approval log

- 2026-12-12T19:19:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
