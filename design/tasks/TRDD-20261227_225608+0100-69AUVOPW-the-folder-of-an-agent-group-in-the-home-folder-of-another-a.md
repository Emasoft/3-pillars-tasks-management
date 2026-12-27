---
trdd-id: 69AUVOPW
title: the folder of an agent group in the home folder of another account is not refused
column: backburner
status: tasked
created: 2026-12-27T22:56:08+0100
updated: 2026-12-27T22:56:08+0100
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
approval-datetime: 2026-12-27T22:56:08+0100
---

# the folder of an agent group in the home folder of another account is not refused

Found on 2026-12-27 by the audit of the guarantor contract (W4). groupOf knows the home folder of the account that runs the tool and the one that HOME names. The folder of a group in the home folder of another account of the same machine is an ordinary folder to the tools, if its rights let this account read it.

## Acceptance

- [ ] such a folder is refused, for the home folder of every account of the machine, on macOS and Linux, held by a test
- [ ] the time that it costs a call is measured

## Approval log

- 2026-12-27T22:56:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
