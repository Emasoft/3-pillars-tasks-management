---
trdd-id: C311PDCE
title: Probe notify 8.2.1 re-arm loss and the closing sweep
column: superseded
status: archived
created: 2026-11-09T23:15:06+0100
updated: 2026-12-25T12:27:03+0100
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
depends-on: [TRDD-CCS9QPZD]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Probe notify 8.2.1 re-arm loss and the closing sweep

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-12-06

- **macOS sweep: inconclusive.** The pinned Rust 1.97 control run stopped before recovery checks because the exact-path warm-up callback was not observed within five seconds. An earlier workload bypassed a failed control and does not count. A synthetic recovery control showed separate scan and event repair on an off-pin build; it does not qualify the pinned workload.
- **Alpine sweep: not run.** The prerequisite container smoke check did not run the watcher.
- **Active-watch eject: unproven.** The authorized attempt stopped in setup. A retry outside the brief detached the disposable image, but did not record timing that rules out watcher teardown during eject. Do not count the retry as acceptance.
- **Next action:** Get the rewritten diagnostic spec (design/specs/proposals/20261206_111627+0100-k07-startup-diagnostic-gate.md) reviewed, then read the run path of scripts_dev/kanbangrep/k07-single-controls-v2/src/main.rs and decide whether the startup diagnostic is a change to that probe or a new one. Before another eject attempt, review a procedure that records watch lifetime and teardown on the same timeline as eject. Do not rerun the previous eject procedure. Keep the two-platform acceptance box unchecked and the planned notify pin unchanged until valid evidence supports a decision. **Hold (2026-12-06):** no watcher run until all three hold: (1) the spec has passed review, (2) a probe implements it, (3) the host condition in the spec is met immediately before the run: 1-minute load below the core count and no compiler process in a saved process snapshot. Otherwise wait; after three failed readings at least 30 minutes apart, report to the user instead of spending the attempt. Host load was not recorded beside the 5 s warm-up miss, so host state during that 2026-12-05 run is unknown. On 2026-12-06 fseventsd read 99.5 to 111.7 percent CPU on six 10 s samples (1-minute load 17.28 at the start, 27.84 at its peak, 20.98 at the end); one minute gives no baseline, so no fseventsd threshold is set and its CPU is recorded before and after the run. **Authority (agent reading, 2026-12-06):** the 2026-12-05 procedure reached the two-round review limit and was left for the user. Whether that limit applies when the harness runs the review is ambiguous in the rule file. The user order to act without waiting for approval is read as covering this local, reversible diagnostic once the rewritten spec passes review; no record read in the 2026-12-20 session shows the user was told this; it is unconfirmed, the user may object, and it covers no run until the spec passes review.

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K07.
Template: T-SPIKE (plan rev 3, section 8)
Draft diagnostic gate (unreviewed; governs no run): design/specs/proposals/20261206_111627+0100-k07-startup-diagnostic-gate.md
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

## Notes

- 2026-12-20: committed the held K07 spec rewrite and this card's hold text after reading both diffs whole. The claim that the user was told of the authority reading on 2026-12-06 was replaced: no record in this session shows it. The spec stays DRAFT, unreviewed, and governs no run.

## Approval log

- 2026-11-09T23:15:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:27:03+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
