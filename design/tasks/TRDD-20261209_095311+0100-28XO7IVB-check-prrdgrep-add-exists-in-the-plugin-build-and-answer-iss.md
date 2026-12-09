---
trdd-id: 28XO7IVB
title: check prrdgrep add exists in the plugin build and answer issue 51
column: backburner
status: tasked
created: 2026-12-09T09:53:11+0100
updated: 2026-12-09T09:53:11+0100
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

## Approval log

- 2026-12-09T09:53:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
