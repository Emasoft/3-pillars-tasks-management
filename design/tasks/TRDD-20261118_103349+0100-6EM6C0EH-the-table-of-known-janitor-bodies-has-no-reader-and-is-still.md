---
trdd-id: 6EM6C0EH
title: The table of known janitor bodies has no reader and is still shipped and pinned by tests
column: dev
status: tasked
created: 2026-11-18T10:33:49+0100
updated: 2026-11-20T00:45:53+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:49+0100
---

# The table of known janitor bodies has no reader and is still shipped and pinned by tests

## Issue

Met on 2026-11-18 (TRDD-QOTJU5XU). `rules/known-janitor-bodies.json` is read by no product code since commit 29a7301 (by a worker's report; `installOne` was read by the main session and has no branch for it). The test plugin roots of `tests/installer.test.mjs` and `tests/data-bin-shim.test.mjs` still copy it, and two installer tests pin its contents. The file ships with the plugin under `rules/`.

## Task

Remove the table, its copies in the test roots and the two tests, in one commit, after a search for any other reader (code, docs, manifests).

## Acceptance

- [ ] The file is gone from the repository and from the shipped plugin; the two test files pass, each run alone.

## Approval log

- 2026-11-18T10:33:49+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T00:41:10+0100 — column → design by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:11+0100 — column → todo by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:11+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:11+0100 — column → plan by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:11+0100 — column → dispatch by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:12+0100 — column → dev by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).

## Notes

2026-11-19 (main session, from TRDD-2OKXDKWB): tests/installer.test.mjs still names the dead gate in code: the helper setJanitor (about line 50), a copy of known-janitor-bodies.json into the fixture root (about line 34) that the installer never reads, and a test title and message near lines 356 and 365 that say known-bodies table. Remove or rename them with the table.
2026-11-20 CORRECTION (main session): the moves through verify_assumptions and plan on 2026-11-20 recorded no assumption check and no plan file; they were bookkeeping before dispatch. The no-reader claim was not re-checked; the worker searches src, scripts, bin, hooks, tests, rules, skills, commands and the manifests first, and stops without removing anything if product code reads the file.
