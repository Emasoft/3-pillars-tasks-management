---
trdd-id: 3YGKB88R
title: Dedupe corpora by design-dir identity
column: todo
status: tasked
created: 2026-11-09T23:15:16+0100
updated: 2026-11-19T20:13:11+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:16+0100
labels: [kanbangrep, kgrep-e4]
---

# Dedupe corpora by design-dir identity

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K39.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] dedupe by the (dev, ino) of the design dir; the as-typed spelling is kept for slugs and porcelain; loops and errors skipped with a warning (D4, D7, D8)
Edge cases (plan section 5 ids): D4, D7, D8

## Approval log

- 2026-11-09T23:15:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes (2026-11-19)

Corpus identity stays (dev, ino); the project above a corpus is its checkout root: design/specs/kanbangrep/cross-corpus.md section 1 (TRDD-QWPRF6EA).
