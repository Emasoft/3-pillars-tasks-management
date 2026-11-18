---
trdd-id: EESXNAAV
title: a worker reports that the tokensaver mod cut whole-file tldr body output of a long source file
column: backburner
status: tasked
created: 2026-11-18T20:07:57+0100
updated: 2026-11-18T20:27:48+0100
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
approval-datetime: 2026-11-18T20:07:57+0100
---

# a worker reports that the tokensaver mod cut whole-file tldr body output of a long source file

## Issue
The K01 stage 1 worker (TRDD-DO90L9NE, report `reports_dev/sonnet-worker/20261118_200356+0100-DO90L9NE-stage1.md`) says its `tldr body` read of `node_modules/js-yaml/lib/js-yaml/loader.js` "hit the tokensaver cut once" and that it re-read lines 160-440 in ranges after the cut (the worker's claim). The user rule `never-cut-output-to-save-tokens` names tokensaver as a tool that removes noise, not one that drops content; a silent cut of a whole-file read is the failure that rule exists to prevent. Not reproduced by the main session.
2026-11-18, second report: the K01 stage 2 worker says a `tldr body` read of four files at once was cut by the tokensaver mod and stored in a harness file it did not open (`reports_dev/sonnet-worker/20261118_202314+0100-DO90L9NE-stage2.md`, "Unverified"); not reproduced by the main session either.
## Task
Reproduce it (`tldr body` on that file, compare the line count printed with `grep -ac ''`). If it reproduces, tell the USER: tokensaver is the user's own mod, so a fix there is the USER's decision; record what tokensaver does with long reads and how an agent can tell it cut something.
## Acceptance
- [ ] Reproduced or not, recorded here; if reproduced, the USER has the finding.

## Approval log

- 2026-11-18T20:07:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
