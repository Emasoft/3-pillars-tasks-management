---
trdd-id: ZFF3H25N
title: fastedit drops a trailing blank line of a snippet and its diff over all backups shows hunks of committed edits
column: backburner
status: tasked
created: 2026-11-18T14:32:28+0100
updated: 2026-11-18T14:32:28+0100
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
approval-datetime: 2026-11-18T14:32:28+0100
---

# fastedit drops a trailing blank line of a snippet and its diff over all backups shows hunks of committed edits

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issues 9 and 10), seen by the builder and not reproduced by the main session:

1. `fastedit` drops a trailing blank line of a snippet and refuses an empty snippet, so a blank line between two blocks can only be added as the LEADING line of a snippet. It cost one review round: a new test was written with no blank line before the next one.
2. `fastedit diff --base all` showed hunks of earlier edits that were already committed (its backups reach back 24 hours), so it is no measure of what one increment changed.
3. `fastedit` keeps its backups under `~/.fastedit/backups`, in the home folder and outside the project.

fastedit is another project's tool. Nothing was changed there and nothing was sent from here.

## Task

Put the three observations before the USER, who decides whether they go to the owner of fastedit. Until then, in this project: a change is measured with `git diff`, and a blank line is added as the leading line of a snippet.

## Acceptance

- [ ] The USER has the observations and the decision (route to the owner or not).

## Approval log

- 2026-11-18T14:32:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
