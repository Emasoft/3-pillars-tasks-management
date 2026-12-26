---
trdd-id: LE2XG0CA
title: the ported mod code cites rule ids of the mods-expert-developer PRRD that name other rules here
column: complete
status: archived
created: 2026-11-19T14:01:01+0100
updated: 2026-12-26T11:08:09+0100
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
approval-datetime: 2026-11-19T14:01:01+0100
parent-trdd: N1WOZXB3
derived: true
derived-kind: eht
implementation-commits: [7ff973b6, 7b216c6d]
---

# the ported mod code cites rule ids of the mods-expert-developer PRRD that name other rules here

## Issue
Found on 2026-11-19 by the two-mods design pass (report reports_dev/mods-expert-developer-agent/20261119_133842+0100-two-mods-design.md, gitignored) and checked by the main agent with a grep for PRRD G over hooks/. 13 lines in hooks/ cite G9.2, G13.1 or G14.1: hooks/switches/logic.ts lines 1, 4 and 262; hooks/switches/register.ts lines 1 and 236; hooks/debug-log/logic.ts line 1; hooks/debug-log/register.ts line 1; hooks/index.ts line 17; hooks/requirements-drafts/register.ts line 38; hooks/handoffs/logic.ts line 514; hooks/handoffs/register.ts line 65; hooks/tests/debug-log.test.ts line 1; hooks/tests/switches.test.ts line 1. These are rules of the PRRD of the mods-expert-developer repository (its design/requirements/PRRD.md: G9.2 on line 13, G13.1 on line 18, G14.1 on line 19), where TRDD-SODNXZNY ported the code from. In this repository G13.1 says the requirements-draft mod is how the human developer communicates requirements, G14.1 says golden rules are made through that mod, and G9.2 does not exist. A reader who follows one of these citations here reads a wrong rule.

## Task
Point each citation at the rule of this PRRD that states the same claim (G58.1: every function of a mod can be switched on and off by the user or by the agent; G59.1: every mod can switch on a debug log; G60.1: the debug log is redacted from secrets), or name the mods-expert-developer repository plainly where this PRRD has no such rule. Only the mods-expert-developer agent changes mod code (USER rule of 2026-11-19).

## Acceptance
- [x] Each PRRD citation in hooks/ names a rule of this PRRD whose text states the cited claim, or names the mods-expert-developer repository.
- [x] This card lists every changed citation with the rule it named before and the rule it names now.
- [x] The mod test files the change touches pass, each run alone.

## Notes

- 2026-12-26: the changed citations, rule named before and now: hooks/switches/logic.ts line 1 and its tool description, hooks/switches/register.ts line 1, hooks/tests/switches.test.ts, hooks/handoffs/register.ts, hooks/requirements-drafts/register.ts and hooks/permission-mode/logic.ts G13.1 to G58.1; hooks/debug-log/logic.ts, hooks/debug-log/register.ts and hooks/tests/debug-log.test.ts G14.1 to G59.1 and G60.1; hooks/handoffs/logic.ts and hooks/index.ts G14.1 to G60.1; three places in hooks/switches G9.2 to rule G9.2 of the PRRD of the mods-expert-developer repository.

## Approval log

- 2026-11-19T14:01:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T11:08:09+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every citation names a rule whose text states the claim; the tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
