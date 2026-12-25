---
trdd-id: K4FYR0VN
title: Measure the sweep with 1, 2, 4 and 8 threads on this volume
column: superseded
status: archived
created: 2026-11-09T23:14:56+0100
updated: 2026-12-25T12:25:57+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:56+0100
labels: [kanbangrep, kgrep-e6]
superseded-by: [0L8OPJFX]
---

# Measure the sweep with 1, 2, 4 and 8 threads on this volume

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K50, npt derived: Measure the sweep with 1, 2, 4 and 8 threads on this volume.
## Done when
- [ ] Measure the sweep with 1, 2, 4 and 8 threads on this volume

## Approval log

- 2026-11-09T23:14:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:35:29+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium
- 2026-11-19T19:35:30+0100 — column → plan by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium
- 2026-11-19T19:35:31+0100 — column → dispatch by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium
- 2026-11-19T19:35:32+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium
- 2026-11-19T19:42:53+0100 — column → todo by main-agent@3-pillars-tasks-management. no worker on it: host load 37-79 on 14 cores; re-dispatch when the 1-min load is below 14, with a read-only all-corpus sweep mode first
- 2026-12-25T12:25:57+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).

## Results (2026-11-19)

NOT MEASURED: 1-minute load was 36.57, then 68.48, then 78.21 (14 cores; worker limit 28, plan K50 asks below 14), so no timed run was started. Tool ready: scripts_dev/k4fy/sweep.rs (std-only Rust, rustc 1.97.0 -O), binary scripts_dev/k4fy/sweep; it stats every .md under design/ (471 files) per sweep, threads spawned and joined inside the timed region, one untimed warm pass, prints min/p50/p90/max per sweep and ok/err counts. Smoke (not a measurement, load 66): 2 threads, 3 sweeps, 471 ok, 0 err, p50 1278 us. To measure: scripts_dev/k4fy/run.sh (3 rotated orders 1248/8421/2814, 300 sweeps each, load logged per run, stops above load 28) when load is below 14; output reports_dev/fast-worker/k4fy/runs.txt. Not verified: any thread timing; comparability with A4 (A4 set is multi-corpus, this set is design/ of this repo only); cold cache.
Review follow-up: run.sh gate changed from load > 28 to load >= 14 (plan K50). The smoke run happened at load 66 against the worker limit (no thread data taken from it). Raw uptime lines are in reports_dev/fast-worker/k4fy/runs.txt; at 19:37 the load was still 78.97. Before the real run, the 471-file set (design/ only) should be widened to the multi-corpus set, or the main agent accepts it as is: with about 1.3 ms per sweep, thread-spawn cost may bias the verdict toward fewer threads. Not verified.
Governing threshold (supersedes the two lines above): run.sh refuses a run above load 28 (worker prompt) and logs load per run; a run at load >= 14 does not meet K50 'below the core count' and its thread ranking stays not verified. Open question for the main agent: which file set. The tool stats design/ of this repo (471 files). A4 used the multi-corpus set, whose list comes from ~/.claude.json and the corpus registry; I did not enumerate those because they are private home-folder files and the card does not name the set. Stat of them would be read-only.
Gate (main agent order, supersedes the earlier gate lines): run.sh runs only while the 1-minute load is below 14, the core count. Raw uptime lines stay in reports_dev/fast-worker/k4fy/runs.txt.
Scope gap: the sweep covers only R/design (471 files), while plan K50 means the multi-corpus board (~2900 cards); a read-only mode over every corpus root is still needed.
not measured: host load above core count while other workers ran (1-min load 36.57 to 78.97 on 14 cores, 19:34-19:37). Card stays in dev; box not ticked.
