---
trdd-id: 4EXJC4GZ
title: The help of trddgrep move does not say when an approver is required
column: backburner
status: tasked
created: 2026-11-18T13:18:39+0100
updated: 2026-11-18T13:18:39+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:18:39+0100
---

# The help of trddgrep move does not say when an approver is required

## Issue

Read by the main session on 2026-11-18 while working TRDD-79G8IBJQ: the help of `trddgrep move` lists `--approver W` among its flags and says nothing about when it is needed. The rule is in the source only (`src/scripts/trddgrep.mjs` lines 2023 to 2040 and `resolveCliIdentity` of `src/lib/trdd-identity.ts`): a move that records an approver (into the archived zone, to `refused`, a proposal to `planned`) resolves an identity, and with neither the flag nor `AID_AUTH` on a machine whose agent registry has rows it is refused. A caller meets this as a move to `dev` that passes and a move to `complete` that is refused with the same command shape.

## Task

Add to the help of `move` one or two lines that say which moves need `--approver` and what a project's main session passes. Code of this repository: a worker writes it from a spec; no test is asked for a help line unless the repository already pins the help text in a test (look first).

## Acceptance

- [ ] The help of `trddgrep move` states when `--approver` is required.

## Approval log

- 2026-11-18T13:18:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
