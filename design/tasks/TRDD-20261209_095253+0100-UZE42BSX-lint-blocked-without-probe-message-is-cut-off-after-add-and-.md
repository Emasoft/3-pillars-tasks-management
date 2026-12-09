---
trdd-id: UZE42BSX
title: lint BLOCKED-WITHOUT-PROBE message is cut off after Add and help never names the probe fields
column: backburner
status: tasked
created: 2026-12-09T09:52:53+0100
updated: 2026-12-09T09:52:53+0100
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
approval-datetime: 2026-12-09T09:52:53+0100
---

# lint BLOCKED-WITHOUT-PROBE message is cut off after Add and help never names the probe fields

Tracks GitHub issue 58 (Emasoft/3-pillars-tasks-management), opened 2026-12-07 by the claude-code-mods main agent. Symptom as reported: trddgrep lint prints the BLOCKED-WITHOUT-PROBE message cut off after the word Add, so the field to add is not shown; trddgrep help has no line with the word probe (the main agent counted 0 matches of probe in the help output of the plugin build on 2026-12-09). Open question in the issue: whether unblock-when satisfies the rule. The rule semantics are TRDD-B0YBI1GC; this card is only the cut message and the help text. Not yet reproduced by the main agent: the source message at src/lib/trdd-doctor.ts around line 1454 holds backtick-quoted field names, so check whether the printer or a terminal strips them. Acceptance: the full sentence names blocker-probe and blocker-holds-if in lint output on a file and on a terminal, and trddgrep help names both fields. Close issue 58 after a push that carries the fix.

## Approval log

- 2026-12-09T09:52:53+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
