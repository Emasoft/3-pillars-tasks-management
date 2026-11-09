---
trdd-id: XTAL7GJL
title: Write and run the card-creation script
column: complete
status: archived
created: 2026-11-09T23:15:05+0100
updated: 2026-11-09T23:24:45+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:05+0100
npt: [QEAK7S5N]
eht: [KSW27O35]
labels: [kanbangrep, kgrep-p]
---

# Write and run the card-creation script

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P06.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [x] every card of this section exists, with its npt, eht, labels and blocked-by
## Steps
- (1) scripts_dev/create-kanbangrep-cards.mjs parses the plan lines. It creates the derived cards first and captures their ids, then the primaries. An npt or eht entry written as a K or P number (such as K94 in K01) names a primary, so a second pass sets those with `set npt` and `set eht` once every id exists. `set` replaces the whole field, so the pass writes the full list (the derived ids plus the primary's id), never only the primary. Then it sets labels and blocked-by. Bodies are passed through `--body "$(cat <file>)"`, never inline text.
  Gate: a `--dry-run` prints every command and the counts of section 9.
- (2) A real 3-card trial, timed.
  Gate: `bin/trddgrep show` shows each card's fields; the review fork passes.
- (3) The batch.
  Gate: the count of new files equals the plan; `bin/trddgrep lint` has no finding on them.
- (4) Commit by name.
  Gate: the stat lists only the new cards.

## Approval log

- 2026-11-09T23:15:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-09T23:24:45+0100 — COMPLETE by main-agent@3-pillars-tasks-management. script written and run: 210 plan cards, lint clean.
