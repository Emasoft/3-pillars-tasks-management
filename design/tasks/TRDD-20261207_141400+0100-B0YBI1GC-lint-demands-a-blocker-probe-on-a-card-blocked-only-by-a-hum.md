---
trdd-id: B0YBI1GC
title: lint demands a blocker probe on a card blocked only by a human decision
column: backburner
status: tasked
created: 2026-12-07T14:14:00+0100
updated: 2026-12-07T14:17:56+0100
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
approval-datetime: 2026-12-07T14:14:00+0100
---

# lint demands a blocker probe on a card blocked only by a human decision

Found 2026-12-07 by the main agent in trddgrep validate: BLOCKED-WITHOUT-PROBE (error) fires on EYZBNSKR, ST0OLEZ4, WMCAMA8S, H4MWHRP0, WSJZJBMS, 3ADY4QB5 and DHFJ9WSD, whose only blocker is a decision: ref. A decision never auto-clears and has nothing to run, so the error cannot be fixed honestly. Related: TRDD-7V9JS39O (complete). Decide whether a decision-only park is exempt or needs a probe that checks for a recorded decision.

## Notes

- 2026-12-07 main agent: wider than decision-only parks. After set blocked-by parked NUXOGD66 (blocked by card ST0OLEZ4) and 8W8NR7S3 (blocked by card BKF4CA49), full validate reported BLOCKED-WITHOUT-PROBE on both. So every park that TRDD-8SX41SOY (in testing) makes automatically creates this error. A card blocker can be judged from the graph, so a probe should not be needed for it; options stay open for the decision kind.
## Approval log

- 2026-12-07T14:14:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
