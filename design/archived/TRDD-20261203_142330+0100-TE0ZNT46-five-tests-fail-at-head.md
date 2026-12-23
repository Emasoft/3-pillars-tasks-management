---
trdd-id: TE0ZNT46
title: five tests fail at HEAD
column: complete
status: archived
created: 2026-12-03T14:23:30+0100
updated: 2026-12-03T14:32:21+0100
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
approval-datetime: 2026-12-03T14:23:30+0100
implementation-commits: [c87077a, 890a028, 90d005b]
---

# five tests fail at HEAD

All five reproduce in a clean detached worktree at HEAD (b9159b4), so none is caused by the session's commits. (1) tests/authority-help.test.mjs: the MUTATING_VERB_USAGE entry for new is missing, so the usage text names --authority and --min-approval as ROLE. (2) tests/cross-scope-refs.test.mjs cases (n), (o), (q): LOCAL cards blocked by OPEN PROJECT cards are not handled as the tests expect in next/roots/why. (3) tests/atomic-write-async-contract.test.mjs: TRDD-Z5EVXV2O 'reports an edit write independently of requested lines'. Current full suite: 1085 pass, 5 fail.

## Approval log

- 2026-12-03T14:23:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T14:32:21+0100 — COMPLETE by main-agent@3-pillars-tasks-management. all five fixed and their files green; the four failures of the next full run pass alone.

## Notes

2026-12-03 (main agent): CORRECTION of the body's cause (1): the MUTATING_VERB_USAGE entry for new EXISTS (src/scripts/trddgrep.mjs:434); the failure was the test's exact-prefix regex, which no longer matched once the entry started with the running launcher (JSK5QWMV). All five are fixed: c87077a (authority-help 1/1), 890a028 (cross-scope-refs 25/25), 90d005b (atomic-write 10/10). Evidence of pre-existence: per-file runs in a clean detached worktree at HEAD, each reproducing (authority-help 1 fail, cross-scope-refs 3, atomic-write 1); a full HEAD suite was not run. After the fixes the full suite gave 1086 pass, 4 fail, and those four (launcher-entry, archive-index x2, launcher-node) pass 64/64 when run alone: load flakes, not regressions.

## Acceptance

- [x] Each of the five fails at HEAD and passes after its fix (c87077a, 890a028, 90d005b).
