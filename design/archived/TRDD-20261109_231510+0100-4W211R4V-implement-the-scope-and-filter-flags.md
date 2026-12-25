---
trdd-id: 4W211R4V
title: Implement the scope and filter flags
column: superseded
status: archived
created: 2026-11-09T23:15:10+0100
updated: 2026-12-25T12:28:44+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:10+0100
eht: [KR18K2M9]
labels: [kanbangrep, kgrep-e2]
superseded-by: [0L8OPJFX]
---

# Implement the scope and filter flags

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K18.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] bare means the current project's corpora; `--all` means host-wide; plus --project, --scope, --workgroup, --assignee, --task-type, --zone and --design-dir (D12, D13)
Edge cases (plan section 5 ids): D13

## Approval log

- 2026-11-09T23:15:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:28:44+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).

## Notes (2026-11-19)

"the current project's corpora" is fixed by design/specs/kanbangrep/cross-corpus.md section 2: the PROJECT and LOCAL corpora of the cwd's checkout root (TRDD-QWPRF6EA).
