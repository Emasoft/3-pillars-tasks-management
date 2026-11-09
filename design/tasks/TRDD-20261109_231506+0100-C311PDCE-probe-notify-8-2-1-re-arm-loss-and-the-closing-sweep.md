---
trdd-id: C311PDCE
title: Probe notify 8.2.1 re-arm loss and the closing sweep
column: todo
status: tasked
created: 2026-11-09T23:15:06+0100
updated: 2026-11-09T23:16:17+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:06+0100
npt: [CCS9QPZD]
labels: [kanbangrep, kgrep-e1]
---

# Probe notify 8.2.1 re-arm loss and the closing sweep

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K07.
Template: T-SPIKE (plan rev 3, section 8)
## Done when
- [ ] rule: keep notify 8.2.1 if 1000 scripted writes during 50 re-arms leave 0 differences after the sweep, on macOS and in an alpine container
## Steps
- (1) Probe crate.
  Gate: it builds.
- (2) macOS run.
  Gate: the counts are recorded.
- (3) Linux run under the section 7 limits.
  Gate: the counts are recorded and the image is removed.
- (4) Check that FSEvents does not block a volume eject (A14-class fact).
  Gate: `diskutil eject` of a test disk image succeeds while it is watched.

## Approval log

- 2026-11-09T23:15:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
