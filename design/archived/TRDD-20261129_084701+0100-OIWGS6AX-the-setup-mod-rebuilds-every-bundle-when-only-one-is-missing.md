---
trdd-id: OIWGS6AX
title: the setup mod rebuilds every bundle when only one is missing
column: superseded
status: archived
created: 2026-11-29T08:47:01+0100
updated: 2026-12-23T10:27:27+0100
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
approval-datetime: 2026-11-29T08:47:01+0100
superseded-by: [0IKZJBOO]
---

# the setup mod rebuilds every bundle when only one is missing

Found on 2026-11-29 while checking TRDD-P0F9IGRW box 3 on a scratch marketplace install of 0.2.4: with only bin/lib/trddgrep.mjs moved aside, the next session start rewrote all four bin/lib bundles (card-graph, prrdgrep, specgrep, trddgrep, all at 08:45, sizes unchanged, trddgrep.mjs byte-identical to the original). The USER ruling quoted on P0F9IGRW forbids building what is already provided; a build is allowed once a bundle is missing, so this is not a breach, but it does more than the card title and Plan v2 item 3 say (build only what is missing). Likely cause, not read in the code: scripts/build_tools.py builds every tool in one esbuild run. Decide whether to build only the missing tools.

## Approval log

- 2026-11-29T08:47:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T10:27:27+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. building only the missing file is settled by building nothing.
