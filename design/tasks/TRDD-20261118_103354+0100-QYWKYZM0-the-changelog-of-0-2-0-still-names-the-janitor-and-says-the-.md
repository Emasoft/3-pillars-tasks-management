---
trdd-id: QYWKYZM0
title: The changelog of 0.2.0 still names the janitor and says the install is unconditional
column: backburner
status: tasked
created: 2026-11-18T10:33:54+0100
updated: 2026-11-18T10:33:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:54+0100
---

# The changelog of 0.2.0 still names the janitor and says the install is unconditional

## Issue

Met on 2026-11-18 (commit 3a7bfe4, TRDD-QOTJU5XU). Two points in the 0.2.0 section of `CHANGELOG.md`: by a worker's report one line (line 26 at that commit) still names the janitor; and the entry on the SessionStart install now says "unconditionally", although the installer installs nothing when `CLAUDE_PLUGIN_DATA` is not set and no rule when a reference fails (read in `scripts/install-rules.mjs` by the main session).

## Task

Reword both lines.

## Acceptance

- [ ] The 0.2.0 section names neither the janitor nor ai-maestro, and its install entry states the two conditions.

## Approval log

- 2026-11-18T10:33:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
