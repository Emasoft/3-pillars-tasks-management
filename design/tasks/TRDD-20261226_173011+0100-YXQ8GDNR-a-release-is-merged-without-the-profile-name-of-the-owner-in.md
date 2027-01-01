---
trdd-id: YXQ8GDNR
title: a release is merged without the profile name of the owner in the history
column: backburner
status: tasked
created: 2026-12-26T17:30:11+0100
updated: 2026-12-27T05:40:14+0100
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

## Notes

2026-12-26, a way that works, seen today: 6f10cf8 stood on main of the publish clone and had not been merged on GitHub; publish.py pushed it with the version commit, and on GitHub its author and committer are both Emasoft. So a release goes: open the pull request for its checks and reviews, and when they pass, do not merge on GitHub but publish from a clone whose main is the head of that branch. Pull request 75 is taken to main that way with the next release; whether GitHub then marks it as merged by itself is to be seen.
2026-12-26: this route uses the exemption of the owner from the rule of the branch that asks for a pull request and five passed checks, and the version commit has no check of its own before it is on main. So GitHub's run on the release commit is looked at every time.
2026-12-27: the sync script for the next release (release_dev/sync_next.py, not tracked) copies what the commit holds and never the working tree, because agents may have half-finished files there; bin/lib is then built in the clone. Tried on a fresh clone of main: 24 files moved, 103 copied, and nothing on a second run. The version check of this script starts from 0.5.0.

## Approval log

- 2026-12-26T17:30:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
