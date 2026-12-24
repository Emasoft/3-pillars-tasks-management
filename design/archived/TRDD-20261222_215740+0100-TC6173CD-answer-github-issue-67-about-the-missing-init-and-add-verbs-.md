---
trdd-id: TC6173CD
title: answer GitHub issue 67 about the missing init and add verbs of prrdgrep
column: complete
status: archived
created: 2026-12-22T21:57:40+0100
updated: 2026-12-24T21:54:56+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-22T21:57:40+0100
---

# answer GitHub issue 67 about the missing init and add verbs of prrdgrep

GitHub issue 67, reported by the jev-auto-allow project on 2026-12-22: prrdgrep help lists neither init nor add. This plugin has both (prrdgrep help prints them; add since v0.2.2). The likely cause is an older launcher on the PATH of the reporter, as in issue 51; which copy they ran is not confirmed.

## Acceptance

- [x] the reporter is told which copy lacks the verbs and how to run the one that has them

## Evidence

- 2026-12-24: the answer on issue 67 names the copy without the verbs, how to see which one runs, and the verbs of this one, each run on the installed 0.3.0. The issue is closed.

## Approval log

- 2026-12-22T21:57:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:54:49+0100 — column → ai_review. The work was done before the release; the evidence was read again by the main agent.
- 2026-12-24T21:54:56+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
