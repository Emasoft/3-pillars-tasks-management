---
trdd-id: YRHSFP7E
title: trddgrep validate GRAPH-FALSE-COMPLETE should tolerate superseded parents and recorded successor work
column: backburner
status: tasked
created: 2026-11-29T08:15:08+0100
updated: 2026-12-01T10:17:12+0100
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

## Verification

2026-12-01: Filtered synthetic validation against the v0.2.4 bundle (blob b9e50678c4a193cbedbcac45fa1b78f5c9290a48, matched to the public tag) and working bundle (blob 6c9ba9433d66009beb84e1da5f1b0dbc7f4ff045) gave the same result. A complete parent with an ordinary open EHT returned exit 1 and ERROR GRAPH-FALSE-COMPLETE. Superseded parents in tasks and archived, and complete parents with a recorded successor through either superseded-by or supersedes, returned exit 0 for this rule. This checks only the selected diagnostic; it does not inspect the reported live cards, test a lifecycle transition or change a frozen parent. GitHub issue #16 was still open at verification.
