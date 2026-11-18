---
trdd-id: 8ZVBIW66
title: Build the in-process Node oracle
column: todo
status: tasked
created: 2026-11-09T23:15:34+0100
updated: 2026-11-18T17:14:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:34+0100
labels: [kanbangrep, kgrep-e11]
npt: [N5LFRS19]
---

# Build the in-process Node oracle

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K94.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [ ] reads cards through the dist modules and writes nothing; the registry and design-dir mtimes are compared before and after

## Approval log

- 2026-11-09T23:15:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Step 1 result (2026-11-18)

A sonnet worker stopped after step 1, as its brief required (report `reports_dev/kanbangrep/20261118_170410+0100-K94-oracle.md`, private, read whole by the main session): `dist/trddgrep.mjs` exports nothing and importing it runs the CLI; the pieces the oracle needs are script-local in `src/scripts/trddgrep.mjs`. Of its three options the main session chose B, after the advisor: move them into `src/lib/pillar/` with a library bundle, so the oracle reads the code trddgrep runs and not a copy of it. That work is TRDD-N5LFRS19, now this card's npt. Constraints for this card from plan section 5 and E1, read whole: X2 compares the mtimes AND the inodes of every corpus dir before and after; K01 step 1 needs a second mode that prints `{data, error}` per frontmatter through gray-matter and js-yaml from `node_modules`. Nothing was written by the worker but scratch under `reports_dev/kanbangrep/K94/`.
