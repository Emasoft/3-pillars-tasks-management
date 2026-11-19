---
trdd-id: LGZDUH72
title: the header of the kanbangrep oracle test does not list its newer tests and the oracle has a stray blank line
column: complete
status: archived
created: 2026-11-18T19:06:10+0100
updated: 2026-11-19T21:36:22+0100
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
approval-datetime: 2026-11-18T19:06:10+0100
implementation-commits: [5dc3fd8]
---

# the header of the kanbangrep oracle test does not list its newer tests and the oracle has a stray blank line

## Issue
`tests/kanbangrep-oracle.test.mjs` lines 1-3 describe the tests of the first draft; the snapshot-scope test and the subprocess run test added in commit a7c5ef9 (TRDD-8ZVBIW66) are not named there. `scripts/kanbangrep-oracle.mjs` has two blank lines after `parseArgs` (lines 159-160). Reported by the step 2 worker (report `reports_dev/sonnet-worker/20261118_190003+0100-8ZVBIW66-K94-step2.md`); the blank lines were read by the main session.
## Task
Make the test header name all eight tests, or describe them by group; remove the extra blank line.
## Acceptance
- [x] The header of the test file matches its tests, and the oracle has one blank line between functions.

## Approval log

- 2026-11-18T19:06:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:36:21+0100 — column → dev by main-agent@3-pillars-tasks-management. header and blank-line fix 5dc3fd8, test file 9/9, diff read by the main agent
- 2026-11-19T21:36:21+0100 — column → testing by main-agent@3-pillars-tasks-management. header and blank-line fix 5dc3fd8, test file 9/9, diff read by the main agent
- 2026-11-19T21:36:22+0100 — column → ai_review by main-agent@3-pillars-tasks-management. header and blank-line fix 5dc3fd8, test file 9/9, diff read by the main agent
- 2026-11-19T21:36:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. header and blank-line fix 5dc3fd8, test file 9/9, diff read by the main agent.

## Result (2026-11-19)

5dc3fd8: header lists the nine tests by group with counts (cards 1, next 1, blocked 2, frontmatter 1, snapshot 2, run 1, arguments 1; grep -c '^test(' gives 9, checked by the main session) and points to the test() titles; one blank line removed after parseArgs; an adjacent-blank-line scan of the oracle finds none. Test file alone 9/9 by the worker report.
