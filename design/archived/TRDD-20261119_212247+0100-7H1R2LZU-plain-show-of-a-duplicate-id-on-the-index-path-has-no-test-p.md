---
trdd-id: 7H1R2LZU
title: plain show of a duplicate id on the index path has no test pin
column: complete
status: archived
created: 2026-11-19T21:22:47+0100
updated: 2026-12-26T09:18:04+0100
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
approval-datetime: 2026-11-19T21:22:47+0100
implementation-commits: [cc66ec1e]
---

# plain show of a duplicate id on the index path has no test pin

## Issue
Read by the main session 2026-11-19 after an advisor check of the TRDD-8N5M0PQV close (60e174c, c8e27a2). tests/index-duplicate-blockers.test.mjs compares `show DUPX0001 --json` on both paths; --json prints the card file's own frontmatter, so that assertion matches with or without the 8N5M0PQV bug. Plain `show` is the form that differed: reports_dev/cheap-worker/i9wk/blocked-probe.txt shows the archived DUPB0001 printing "blocked by OPEN0001" on the index path before the fix. The 8N5M0PQV Results and both commit messages say show did not differ; git notes on both commits correct that.
## Task
Add to tests/index-duplicate-blockers.test.mjs an assertion that plain `show DUPX0001` gives the same output with and without --no-index and prints no "blocked by" line. Show it fails against the pre-fix bundle (reports_dev/fast-worker/8n5m/prefix/dist) and passes on the current dist.
## Acceptance
- [x] Plain show of an archived duplicate copy with no blocker is pinned equal on both paths, and the pin fails on the pre-fix bundle.

## Notes

- 2026-12-26: the pin fails when the index fix is taken out of the source; the saved old program could not load its index library, so it was not used for that.

## Approval log

- 2026-11-19T21:22:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:18:04+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
