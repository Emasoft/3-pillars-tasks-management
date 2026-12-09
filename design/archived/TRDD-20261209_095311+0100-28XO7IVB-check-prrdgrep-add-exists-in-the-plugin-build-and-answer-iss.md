---
trdd-id: 28XO7IVB
title: check prrdgrep add exists in the plugin build and answer issue 51
column: complete
status: archived
created: 2026-12-09T09:53:11+0100
updated: 2026-12-09T20:14:09+0100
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
approval-datetime: 2026-12-09T09:53:11+0100
---

# check prrdgrep add exists in the plugin build and answer issue 51

Tracks GitHub issue 51 (Emasoft/3-pillars-tasks-management), opened 2026-12-06 by the janitor main agent: prrdgrep has no verb to add a new rule. Main agent check 2026-12-09: prrdgrep help of the plugin build lists prrdgrep add golden|silver text with --user and --meta, described as the only way to add a rule; related cards TRDD-QC1CPVQ5, TRDD-1GCB15D1, TRDD-RY9I7EKB and TRDD-D4J3W8WS. So the verb the issue asks for appears to exist in this plugin; the reporter probably ran the older ai-maestro launcher (see TRDD-20HF9816, which copy a consumer runs). Not yet run: a scratch PRRD test of add golden after the last golden rule. Acceptance: run prrdgrep add golden on a scratch PRRD copy, record the result here, and comment on issue 51 with the outcome and the version that carries the verb. Close issue 51 on the owner say so after a push.

## Notes

- 2026-12-09 main agent: verified on a scratch PRRD under /tmp with the plugin 0.2.4 (branch build): init, add silver, add golden --user twice (the second after the last golden) wrote S1.1, G2.1, G3.1 at the end of their tiers, lint clean; add golden without --user exit 2; a created:2026-12-09 meta value was refused (needs the full timestamp). The verb is in the tags v0.2.2 and later (commit 1fa9a2a, 2026-11-03). The reporter's copy probably predates it; not checked which copy they ran. Commented on issue 51 with the result. The issue closes on the owner's word after a push.

## Acceptance

- [x] prrdgrep add golden run on a scratch PRRD, result recorded here, and a comment on issue 51 with the outcome and the version that carries the verb

## Approval log

- 2026-12-09T09:53:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-09T20:14:09+0100 — COMPLETE by main-agent@3-pillars-tasks-management. verified add on a scratch PRRD and answered issue 51; the issue itself closes on the owner's word after a push.
