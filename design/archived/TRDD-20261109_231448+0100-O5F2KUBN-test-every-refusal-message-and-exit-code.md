---
trdd-id: O5F2KUBN
title: Test every refusal message and exit code
column: superseded
status: archived
created: 2026-11-09T23:14:48+0100
updated: 2026-12-25T12:24:23+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:48+0100
labels: [kanbangrep, kgrep-e2]
superseded-by: [0L8OPJFX]
---

# Test every refusal message and exit code

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K12, eht derived: Test every refusal message and exit code.
## Done when
- [ ] Test every refusal message and exit code

## Approval log

- 2026-11-09T23:14:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:24:23+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).

## Notes

- 2026-11-19 (main agent): carried from TRDD-JWJNKL5S, whose table is design/specs/kanbangrep/trddgrep-refusal-formats.md (6f12f10, 162 rows): the exits of rows 144, 145 and 160 are marked not traced, and the inner texts behind rows 142, 144 and 146 (json-io errors) and the guard and completion texts at the S: lines of spec section 5 are placeholders. Trace and pin each of them in this card's tests.
- 2026-11-19 (main agent, after closing TRDD-JWJNKL5S): the close rested on a later read of the finisher report (reports_dev/fast-worker/20261119_192023+0100-JWJNKL5S-finish.md) and of src/scripts/trddgrep.mjs:1800-1812 and src/lib/trdd-store.ts:600-620 and :1814-1875, which confirm row 134 (append without --create is refused with exit 2 before appendToSection runs, so SectionNotFoundError is unreachable from trddgrep). The table is complete EXCEPT the inner texts and exits that spec section 5 lists as not read or not traced; those are this card's to trace. The last main-table row is 162, equal to the row count. The spec stays status draft until this card has traced them.
