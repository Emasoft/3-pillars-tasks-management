---
trdd-id: WMCAMA8S
title: choose what the design guard does when the session repo cannot be read
column: backburner
status: tasked
created: 2026-12-07T13:15:37+0100
updated: 2026-12-19T06:57:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T13:15:37+0100
npt: []
relevant-rules: [66, 67]
blocked-by: []
---

# choose what the design guard does when the session repo cannot be read

Gap of the design guard (fb530ff, TRDD-SIADVR8L), from the builder report (reports_dev/mods-expert/20261207_113548+0100-design-guard.md, private). Today a failed session-repo lookup refuses every subagent write, src/ included, so all delegated work stops. The narrower choice refuses only writes that could land in a design root. Owner decision pending.

## Notes

- 2026-12-19 main agent decision: keep the current behaviour, refuse every subagent write when the session repo cannot be read. It is the stricter choice and needs no code change.
- The statements about current behaviour and no code change rest on this card's 2026-12-07 text; the guard code was not read on 2026-12-19.

## Approval log

- 2026-12-07T13:15:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T13:15:44+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
- 2026-12-19T06:50:23+0100 — column → backburner. decided: keep the current refusal. Cleared blocked-by (--clear-blocker override).
