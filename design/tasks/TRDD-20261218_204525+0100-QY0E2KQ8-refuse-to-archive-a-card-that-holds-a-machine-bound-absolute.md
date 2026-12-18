---
trdd-id: QY0E2KQ8
title: refuse to archive a card that holds a machine-bound absolute path
column: dev
status: tasked
created: 2026-12-18T20:45:25+0100
updated: 2026-12-18T22:29:09+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T20:45:25+0100
---

# refuse to archive a card that holds a machine-bound absolute path

Part of GitHub issue 63 that needs no USER ruling, because it only tightens a gate. Both archive routes (move into an archived column, and the archive verb) refuse a card whose text holds a home-folder path (macOS, Linux or Windows form), and name the line so the author fixes it while the card can still change. It stops new cases only; the four reported archived cards stay as they are. Same pattern as the derived-flag gate on move (TRDD-Y033P6CY). Related TRDD-B96KOJGE.

## Design

2026-12-18 main agent: the gate must run while the card body can still be edited, that is when a card first enters a finished column and when the archive verb takes an unfinished card. A finished card not yet archived is frozen, so the gate must not refuse it or it could never be archived nor fixed. Placeholder account names such as a name in angle brackets must pass. Build after the issue 62 code review returns, so the files under review do not move.

## Notes

2026-12-18 built in 05cba73 (automatic commit) and 4dec158. archive-path-gate 10 of 10. Left before testing: add the new refusal to design/specs/kanbangrep/trddgrep-refusal-formats.md.

## Approval log

- 2026-12-18T20:45:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T22:15:39+0100 — column → dev. review done; building the gate.
