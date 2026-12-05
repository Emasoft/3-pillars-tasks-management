---
trdd-id: C311PDCE
title: Probe notify 8.2.1 re-arm loss and the closing sweep
column: todo
status: tasked
created: 2026-11-09T23:15:06+0100
updated: 2026-12-05T05:49:13+0100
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

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-12-05

- **macOS sweep: inconclusive.** The pinned Rust 1.97 control run stopped before recovery checks because the exact-path warm-up callback was not observed within five seconds. An earlier workload bypassed a failed control and does not count. A synthetic recovery control showed separate scan and event repair on an off-pin build; it does not qualify the pinned workload.
- **Alpine sweep: not run.** The prerequisite container smoke check did not run the watcher.
- **Active-watch eject: unproven.** The authorized attempt stopped in setup. A retry outside the brief detached the disposable image, but did not record timing that rules out watcher teardown during eject. Do not count the retry as acceptance.
- **Next action:** Review the pinned macOS startup and recovery controls before dispatching the acceptance workload. Before another eject attempt, review a procedure that records watch lifetime and teardown on the same timeline as eject. Do not rerun the previous eject procedure. Keep the two-platform acceptance box unchecked and the planned notify pin unchanged until valid evidence supports a decision.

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
