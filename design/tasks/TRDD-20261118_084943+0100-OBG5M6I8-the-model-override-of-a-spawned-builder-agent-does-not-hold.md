---
trdd-id: OBG5M6I8
title: The model override of a spawned builder agent does not hold
column: backburner
status: tasked
created: 2026-11-18T08:49:43+0100
updated: 2026-11-18T08:49:43+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:43+0100
---

# The model override of a spawned builder agent does not hold

## Issue

On 2026-11-18 the mods-expert-developer agent was started three times with the Agent tool's model override set to Sonnet. Each of its reports names the session's larger model. The definition of that agent names no model. The three runs used about 392k, 443k and an unrecorded number of subagent tokens for bounded builds.

## Task

Find why the override is not honoured for this agent type (the agent definition, the plugin that ships it, or the harness), and what makes a builder of mod code run on the model it was asked to run on. Until then every dispatch of that agent states its expected cost first.

## Notes

The agent belongs to another plugin; this repository must not write there. A fix in that plugin or a report to its owner is the USER's call. A worker type pinned to Sonnet exists for other work, but the USER's order names the mods-expert-developer agent as the builder of mod code.

## Acceptance

- [ ] The cause is named with evidence, or the card says what was tried and what is left.
- [ ] A way to run the builder on the requested model is recorded, or the USER has decided otherwise.

## Approval log

- 2026-11-18T08:49:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
