---
trdd-id: IOD5AQG0
title: Atomic TRDDs with prerequisites and a fresh blocked view in trddgrep and the index
column: backburner
status: tasked
created: 2026-12-07T09:15:23+0100
updated: 2026-12-07T12:15:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: audit
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T09:15:23+0100
relevant-rules: [81, 82, 83, 84]
eht: [JFD6K4RP, 8SX41SOY, NUXOGD66, 25SA1EEV, EYZBNSKR, Y2GGSXD0, G16IRDB1, ST0OLEZ4, QY8C91GH, UALRVLPL]
npt: []
---

# Atomic TRDDs with prerequisites and a fresh blocked view in trddgrep and the index

USER, 2026-12-07, verbatim: "another rule: always break down a task into smaller tasks and create TRDDs for each subtasks, instead of one monolitic and big TRDD file. TRDD must be focused and single task, when possible. this will enforce a strong and constant verification of each TRDD dependency from the others TRDD, but that is integrated in the TRDD design from the beginning. every TRDD always reports the TRDD that are needed to be completed before it can be put in development. And the blocked column of the kanban exist to keep track of all the TRDD waiting for other TRDD to complete, so that those blockers will be given priority. Audit the current system and make sure the trddgrep and the kanban tools report those informations updated and fresh every time via the indexer."

## Owner decisions

- USER, 2026-12-07, verbatim, asked whether the order also becomes golden rules: "of course yes." Recorded as golden rules 81 to 84 (commit 7aa8164).
## Findings

- Audit 2026-12-07 (report private, reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md). Main agent read the cited source lines for PAST_DEV (src/lib/trdd-doctor.ts:1591), BLOCKER_FIELDS (src/lib/trdd-graph.ts:327) and the stat identity (src/lib/pillar/freshness.ts:152-171); the rest rests on the report. Every read already syncs the index; next excludes cards with open npt or blocked-by; why and the board flag them. Gaps, one card each, all listed in eht: JFD6K4RP npt gate at dev, 8SX41SOY blocked-by moves to blocked, NUXOGD66 stale index on mtime-preserving edits, 25SA1EEV board blockers first, EYZBNSKR lint for missing npt and bundled tasks, Y2GGSXD0 eht and unblock-when read, G16IRDB1 next working columns, ST0OLEZ4 index outside design.
## Approval log

- 2026-12-07T09:15:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
