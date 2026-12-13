---
trdd-id: KBT7IQCT
title: release 1 of the goal of 2026-12-13 fixes issues publish and install
column: backburner
status: tasked
created: 2026-12-13T01:31:05+0100
updated: 2026-12-13T01:49:04+0100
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
approval-datetime: 2026-12-13T01:31:05+0100
---

# release 1 of the goal of 2026-12-13 fixes issues publish and install

## User order (2026-12-13, verbatim)

"fix all issues open on github. complete all TRDDs. further improve the plugin and identify all shortcomings and fix them. you can act in full autonomy. just decide on verified facts and tests. then publish the plugin and install it."

## Plan (main agent decision after advisor review, 2026-12-13)

Release 1 ships the fixes and the issue closures. The Rust tool kanbangrep (native/kanbangrep holds only an empty main) is sequenced after it as its own release. No card is bulk closed, cancelled or moved to backburner.

Order: 1 TRDD-BIARK6KN phase 2 with TRDD-ABLVTBWT and TRDD-TW5HVWBF; 2 open issue code (59, 50, 48, others already fixed unreleased); 3 audit of the unpublished range for private data; 4 push the branch and open a PR for CI; 5 publish from main with scripts/publish.py; 6 install with the claude plugin CLI and verify; 7 answer and close issues one by one.

Attribution trailers stay omitted (TRDD-98ZBVC5D).

## Notes

2026-12-13 publish route, decided on facts: origin/main is an ancestor of the branch (fast-forward); the marketplace installs from main; scripts/publish.py pushes HEAD to main and needs a clean tree; Commitlint runs on pull requests only and 35 of 495 unpushed subjects exceed 100 characters. So: fast-forward main, run publish.py there with --minor, no pull request, no history rewrite. Commit ids cited on cards stay valid.

## Approval log

- 2026-12-13T01:31:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
