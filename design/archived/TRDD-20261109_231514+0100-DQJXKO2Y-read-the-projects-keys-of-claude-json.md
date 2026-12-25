---
trdd-id: DQJXKO2Y
title: Read the projects keys of .claude.json
column: superseded
status: archived
created: 2026-11-09T23:15:14+0100
updated: 2026-12-25T12:30:28+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:14+0100
npt: [9H28YGCM]
eht: [5R4UZYL2]
labels: [kanbangrep, kgrep-e4]
depends-on: [TRDD-9H28YGCM]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Read the projects keys of .claude.json

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K32.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] only the keys are kept; a re-read happens only on a size or mtime change; edge cases D1, D2, D3, D10 and X3
## Steps
- (1) Check where CLAUDE_CONFIG_DIR puts .claude.json, in the Claude Code settings docs.
  Gate: the doc line is cited on the card.
- (2) Fixtures: missing, torn, no projects key, projects not an object.
  Gate: each gives its row of section 5.
Edge cases (plan section 5 ids): D1, D2, D3, D10, X3

## Approval log

- 2026-11-09T23:15:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:11:48+0100 — column → blocked. Set by fix from depends-on.
- 2026-12-25T12:30:28+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX). Cleared blocked-by (--clear-blocker override).
