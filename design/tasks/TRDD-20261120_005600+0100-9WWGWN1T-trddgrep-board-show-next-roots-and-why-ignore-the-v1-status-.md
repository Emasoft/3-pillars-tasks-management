---
trdd-id: 9WWGWN1T
title: trddgrep board show next roots and why ignore the v1 status mapping that the lint graph checks apply
column: backburner
status: tasked
created: 2026-11-20T00:56:00+0100
updated: 2026-11-20T00:56:00+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-20T00:56:00+0100
---

# trddgrep board show next roots and why ignore the v1 status mapping that the lint graph checks apply

## Issue
Met on 2026-11-20 by the docs worker of TRDD-26FJ28AN (report reports_dev/fast-worker/docs-qy-26/20261120_004816+0100-report.md, four probes on temp corpora). The reference rules/references/trdd-design-tasks-full.md (v1 mapping table, about line 830) says a card with status: and no column: is read through the v1 mapping. Only the graph checks of lint do that: src/lib/trdd-graph.ts:370 resolveTrddColumn, used by toGraphNode. src/lib/trdd-store.ts:195 and src/lib/pillar/card-graph.ts:105 and :143 read column: only, with the fallback (none). So the board lists a v1 card under NO COLUMN, show prints (none), and a v1 blocker with status: completed still holds up its cards in the board, next, roots and why, while lint calls the same blocker complete. lint also reports COLUMN-MISSING for that card. (Source lines are by the worker report; not yet read by the main session.)
## Task
Decide one rule for a v1 card and apply it in every reader: either all readers apply the mapping read-only, as the reference says, or none does and the reference says so. Then rewrite the reference paragraph after the mapping table, which now describes the disagreement and cites this card.
## Acceptance
- [ ] The board, show, next, roots, why, unblocks and the lint graph checks read a v1 card the same way, with one test per reader on a v1 card.
- [ ] The reference paragraph after the v1 mapping table states the one rule and no longer describes a disagreement.

## Approval log

- 2026-11-20T00:56:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
