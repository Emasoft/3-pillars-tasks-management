---
trdd-id: KXQYGBUG
title: Implement strict argument parsing with `--` and `--opt=value`
column: todo
status: tasked
created: 2026-11-09T23:15:08+0100
updated: 2026-12-23T07:13:47+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:08+0100
npt: [JWJNKL5S]
eht: [O5F2KUBN]
labels: [kanbangrep, kgrep-e2]
depends-on: [TRDD-JWJNKL5S]
blocked-by: []
---

# Implement strict argument parsing with `--` and `--opt=value`

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K12.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] an unknown flag, a missing value, a repeated flag or a wrong positional count exits 2 with a one-line fix hint; `--` and `--x=y` are accepted (C14, O3)
## Steps
- (1) Tabulate trddgrep's refusal texts.
  Gate: the table is in the test file.
- (2) Tests for each refusal and acceptance.
  Gate: they fail.
- (3) Implement it without clap derive if that keeps the binary smaller, measured.
  Gate: they pass, and the binary size delta is recorded.
Edge cases (plan section 5 ids): O3

## Approval log

- 2026-11-09T23:15:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
