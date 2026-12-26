---
trdd-id: YXQ8GDNR
title: a release is merged without the profile name of the owner in the history
column: backburner
status: tasked
created: 2026-12-26T17:30:11+0100
updated: 2026-12-26T17:30:11+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T17:30:11+0100
---

# a release is merged without the profile name of the owner in the history

The rebase merge of pull request 73 (release 0.5.0) kept the author and wrote the profile name of the owner as committer on six commits of main; the merge of 0.4.0 had it on one. Public history is not rewritten, so these stay.

## Acceptance

- [ ] a way to merge that writes neither author nor committer with that name is tried in a scratch repository and written down for the next release

## Approval log

- 2026-12-26T17:30:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
