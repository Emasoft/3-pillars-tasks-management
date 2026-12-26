---
trdd-id: F5O7QBYD
title: reproduce move complete with superseded-by dropping the superseded-by value
column: complete
status: archived
created: 2026-11-05T03:36:01+0100
updated: 2026-12-26T09:12:59+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:01+0100
implementation-commits: [cc66ec1e]
---

# reproduce move complete with superseded-by dropping the superseded-by value

Item 2 (staging list v4, 2026-11-04, spike). NOT YET REPRODUCED. The move path passes --superseded-by only to archiveTrdd (trddgrep.mjs 2001; orch-read by grep of every mention at 336, 1928, 1935 and 2001; the archive verb also passes it at 2070, 2079 and 2188). archiveTrdd writes superseded-by only when state is superseded (trdd-store.ts:2082; orch-read). Spike: run `trddgrep move X complete --superseded-by Y` in a scratch corpus, record the exit code and whether superseded-by landed; if it is dropped, file the bugfix (refuse the flag unless the target is superseded).

## Acceptance

- [x] move refuses --superseded-by unless the target is superseded, and archive unless --as superseded: a value that nothing records is no success

## Notes

- 2026-12-26: tests/move-gate.test.mjs holds both verbs.

## Approval log

- 2026-11-05T03:36:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:12:59+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
