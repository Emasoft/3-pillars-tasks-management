---
trdd-id: M2W23GB8
title: Verify the launchers on Windows with Git Bash and with the node entry
column: todo
status: tasked
created: 2026-12-04T20:46:15+0100
updated: 2026-12-04T20:46:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-04T20:46:15+0100
---

# Verify the launchers on Windows with Git Bash and with the node entry

P0F9IGRW box 8 needs a Windows machine, which this host does not have. On Windows with Git Bash: each tool runs by bare name through its bash launcher in bin/. On Windows without Git Bash, where Claude Code registers no Bash tool: each runs as `node <root>/bin/<tool>.mjs`, and the setup mod installs the runtime dependency there too. The better-sqlite3 wording in P0F9IGRW box 8 is stale since XIVKGKWM replaced it with the built-in node:sqlite; the check must target what ships now. CI covers the bundle build on Windows but runs no launcher.

## Approval log

- 2026-12-04T20:46:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
