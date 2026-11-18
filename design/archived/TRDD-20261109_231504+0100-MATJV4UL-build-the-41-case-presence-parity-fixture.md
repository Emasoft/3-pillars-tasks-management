---
trdd-id: MATJV4UL
title: Build the 41-case presence-parity fixture
column: cancelled
status: archived
created: 2026-11-09T23:15:04+0100
updated: 2026-11-18T01:24:03+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:04+0100
eht: [RM8LFBHI]
labels: [kanbangrep, kgrep-p]
---

# Build the 41-case presence-parity fixture

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P02.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [ ] each case dir under tests/fixtures/presence-parity holds installed_plugins.json, an optional settings.json and expected.txt
## Steps
- (1) Generate the 41 cases from the agreed list.
  Gate: `find … -name expected.txt | wc -l` is 41.
- (2) Write MANIFEST.sha256 (sorted).
  Gate: `sha256sum -c MANIFEST.sha256` passes.
- (3) Add the test.
  Gate: it passes on Node 22 and 26.
- (4) Commit, then send the janitor the SHA and the MANIFEST digest.
  Gate: the janitor's reply is recorded.

## Approval log

- 2026-11-09T23:15:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:24:03+0100 — CANCELLED by main-agent@3-pillars-tasks-management. the presence gate this fixture tested was removed in commit 29a7301 (TRDD-QOTJU5XU, owner directive of 2026-11-10 that this plugin knows no other plugin); the fixture and its two tests were removed on 2026-11-18.
