---
trdd-id: F4POR8CA
title: The deps install lock of the setup mod holds no pid or token, so a cut install blocks deps for up to 10 minutes
column: complete
status: archived
created: 2026-11-28T18:14:14+0100
updated: 2026-11-28T20:10:46+0100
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
approval-datetime: 2026-11-28T18:14:14+0100
implementation-commits: [6aa416a]
---

# The deps install lock of the setup mod holds no pid or token, so a cut install blocks deps for up to 10 minutes

Found 2026-11-28 in the 5d live runs of TRDD-P0F9IGRW (run A5, report reports_dev/mods-expert-developer-agent/20261128_180307+0100-p0f9-inc5d-paused.md). The deps lock is an mkdir folder with no pid or token, so a session cut during npm ci (an interactive /exit) leaves it, and later starts wait 60 s and give up until it is 10 minutes old. Give it the pid and token form of the rules lock, so the next start breaks it at once when its owner is gone; keep it readable by ensure-deps.sh lock breaking (rmdir fails on a non-empty folder) or decide that the old script no longer needs to read it.

## Approval log

- 2026-11-28T18:14:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28T20:10:46+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in 6aa416a; typecheck:hooks 0, plugin-setup-scripts 39/39, plugin-setup-config 13/13, hooks kit 519 pass 0 fail, run by the main agent on the final tree.

## Acceptance

- [x] The deps install lock names its session (CLAUDE_PID) and step runner in an owner record beside the folder, breaks at once only when both are gone, and frees only with its own token; the lock scripts are tested for real.
