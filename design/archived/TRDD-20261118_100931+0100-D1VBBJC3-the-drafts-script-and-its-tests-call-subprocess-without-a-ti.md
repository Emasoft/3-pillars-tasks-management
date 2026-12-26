---
trdd-id: D1VBBJC3
title: The drafts script and its tests call subprocess without a timeout
column: complete
status: archived
created: 2026-11-18T10:09:31+0100
updated: 2026-12-26T05:50:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:09:31+0100
implementation-commits: [ccc10f95]
---

# The drafts script and its tests call subprocess without a timeout

## Issue

Met on 2026-11-18 while building increment 4 of TRDD-4CMN5E0B (commit 9827711). `skills/mods-requirements-drafts-list/scripts/drafts.py` runs `git worktree list --porcelain` with `subprocess.run` and no timeout (one call; before the change it was one `git rev-parse` call, also without one). `tests/test_requirements_drafts.py` has eight such calls. Counted by the main session: 9 lines with `subprocess.run(` in the two files, 0 lines with `timeout`. By the builder's report the scanner (ubs, rule `py.security.subprocess-timeout`) gives 9 warnings, 7 before the change; the 2 more come from the new git calls of the tests. No critical finding. ACCEPTED AS A RISK for the commit: a git that hangs (a lock, a prompt, a network file system) hangs the list skill with no message.

## Task

Decide whether the script gets a timeout on its git call and what it does when the time is over (the owner's rule is fail fast: an error and a non-zero exit, no fallback to the working directory). The tests can take one shared timeout in their helpers.

## Acceptance

- [x] The decision is on this card; if a timeout is added, a test shows the error path.

## Notes

- 2026-12-26: decided: 30 s for the git call, one error line and exit 2; a test with a git that never answers shows it.

## Approval log

- 2026-11-18T10:09:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:50:25+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
