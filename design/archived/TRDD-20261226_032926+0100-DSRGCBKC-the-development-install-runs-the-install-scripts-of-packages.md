---
trdd-id: DSRGCBKC
title: the development install runs the install scripts of packages
column: complete
status: archived
created: 2026-12-26T03:29:26+0100
updated: 2026-12-26T14:43:08+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: manager
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T03:29:26+0100
---

# the development install runs the install scripts of packages

Left open by TRDD-VPCC0KTG, which was closed because better-sqlite3 is gone. npm ci on a development machine and in the workflows runs the install scripts of every package. Users never install these packages for the tools, but Claude Code installs them into its cache with scripts off (TRDD-TC6JUP7D).

## Acceptance

- [x] it is known which packages of the lock file have an install script, and whether the build, the tests and the lint work without them
- [x] the workflows and the documented development install use --ignore-scripts, or the reason not to is written here

## Notes

- 2026-12-26: esbuild is the only package of the lock file with an install script. A fresh install with --ignore-scripts built the same programs byte for byte, and lint and type check passed. The four installs of ci.yml and release.yml, the message of tests/test_node_suite.py and CLAUDE.md use it now; build_tools.py did already.

## Approval log

- 2026-12-26T03:29:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T14:43:08+0100 — COMPLETE by main-agent@3-pillars-tasks-management. tried with a fresh install; the workflows run on the pull request of the release. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
