---
trdd-id: T22R5QOK
title: The node test suite fails when the repo itself sits under the temp dir because the registry never registers a corpus there
column: complete
status: archived
created: 2026-11-28T20:50:06+0100
updated: 2026-12-26T05:51:21+0100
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
approval-datetime: 2026-11-28T20:50:06+0100
implementation-commits: [ccc10f95]
---

# The node test suite fails when the repo itself sits under the temp dir because the registry never registers a corpus there

Found 2026-11-28 by the final pre-publish gate of TRDD-P3A58658 (report reports_dev/sonnet-worker/20261128_204801+0100-final-gate.md). On a fresh clone of e73bc10 under /tmp, npm test failed 14 of 985: 12 tests in tests/registry.test.mjs, 1 in tests/index-location-gaps.test.mjs (line 572) and 2 in tests/verify-all-spellings.test.mjs (lines 46, 60), mostly ENOENT on <test dir>/.claude/3-pillars/corpora.json. src/lib/pillar/registry.ts lines 51-59 skip registering any corpus under os.tmpdir() or /tmp (on purpose: fixtures and scratch copies stay out of the host list), and these tests build their corpora under tests_dev/ inside the repo, so a repo cloned under /tmp puts them under the temp root. A copy outside /tmp passed 985 of 985 (diagnostic run on de680fd). CI checkouts are not under the temp dir, so CI is not affected. Decide: build these fixtures outside the temp root whatever the repo location, or document that the suite runs only from a checkout outside the temp dir, with a test that says so clearly when it is not.

## Acceptance

- [x] the suite of a checkout under a temp folder says why these cases do not run, and fails none of them

## Notes

- 2026-12-26: decided: a case that needs a registered project is skipped with the reason when the checkout lies under a temp folder. In the main checkout all of them run and pass.

## Approval log

- 2026-11-28T20:50:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:51:21+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
