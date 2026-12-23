---
trdd-id: YRHSFP7E
title: trddgrep validate GRAPH-FALSE-COMPLETE should tolerate superseded parents and recorded successor work
column: complete
status: archived
created: 2026-11-29T08:15:08+0100
updated: 2026-12-03T07:41:32+0100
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
approval-datetime: 2026-11-29T08:15:08+0100
---

# trddgrep validate GRAPH-FALSE-COMPLETE should tolerate superseded parents and recorded successor work

From GitHub issue #16 (https://github.com/Emasoft/3-pillars-tasks-management/issues/16); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: overlaps TRDD-GCHCG10O and TRDD-DHFJ9WSD; openFlockChildren and isRecordedSuccessor may already tolerate a recorded successor and a superseded parent; check the code before changing it.
- 2026-12-03T07:41:32+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Verification

2026-12-01: Filtered synthetic validation against the v0.2.4 bundle (blob b9e50678c4a193cbedbcac45fa1b78f5c9290a48, matched to the public tag) and working bundle (blob 6c9ba9433d66009beb84e1da5f1b0dbc7f4ff045) gave the same result. A complete parent with an ordinary open EHT returned exit 1 and ERROR GRAPH-FALSE-COMPLETE. Superseded parents in tasks and archived, and complete parents with a recorded successor through either superseded-by or supersedes, returned exit 0 for this rule. This checks only the selected diagnostic; it does not inspect the reported live cards, test a lifecycle transition or change a frozen parent. GitHub issue #16 was still open at verification.
2026-12-03: re-probed on the shipped bundle with clean synthetic cards. SUPR0001 (superseded, eht CHLD0001) and CMPL0002 (complete, superseded-by CHLD0001) produce no GRAPH-FALSE-COMPLETE; CMPL0001 (complete, ordinary open child) still does. openFlockChildren/isRecordedSuccessor in src/lib/trdd-graph.ts implement exactly this.

## Acceptance

- [x] A superseded parent tolerates open children.
- [x] A completed parent tolerates a child recorded as successor through `superseded-by:` on the parent or `supersedes:` on the child.
- [x] A completed parent with an ordinary open child still gets GRAPH-FALSE-COMPLETE (by design; not relaxed).
