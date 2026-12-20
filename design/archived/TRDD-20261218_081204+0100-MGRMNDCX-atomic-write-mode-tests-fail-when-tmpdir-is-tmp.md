---
trdd-id: MGRMNDCX
title: atomic-write mode tests fail when TMPDIR is /tmp
column: complete
status: archived
created: 2026-12-18T08:12:04+0100
updated: 2026-12-20T12:42:28+0100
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
approval-datetime: 2026-12-18T08:12:04+0100
---

# atomic-write mode tests fail when TMPDIR is /tmp

Observed 2026-12-18: the two 'preserves existing POSIX mode' tests (atomic-write sync and async contract) fail with TMPDIR=/tmp, expected 1517 (02755) got 493 (0755). Cause verified: a folder made under /tmp takes group wheel (gid 0), which the user is not in, so the setgid bit is dropped; a folder in the project takes group staff and both test files pass there. The tests should place their scratch folder where setgid survives or assert only what the platform allows. Do not weaken the mode-preservation assertion.

## Notes

2026-12-18 cause verified: the sync contract test run alone with TMPDIR=/tmp gives 6 pass 1 fail (mode 02755 not preserved); both files pass 18 of 18 with the default temp folder.
The body line saying the cause is likely and not verified is superseded: both mode test files fail alone with TMPDIR=/tmp and pass with TMPDIR set to a gitignored tests_dev/tmp folder in the project.
2026-12-18 the in-project temp folder is not a substitute: two DD2 tests of index-location-gaps fail with TMPDIR inside the repository and pass under /tmp. So neither folder passes the whole suite; this blocks a clean pre-push run.
2026-12-18 correction: a /tmp subfolder set to group staff passes both mode test files, so the pre-push run is not blocked; run the suite with TMPDIR pointing at such a folder. The note saying neither folder passes is superseded.
- 2026-12-19 main agent: both test files now give their scratch folder the process group, so setgid survives under /tmp. With TMPDIR=/tmp they pass 18 of 18. No assertion changed.

## Acceptance

- [x] both atomic-write mode tests pass with TMPDIR=/tmp and the mode-preservation assertion is unchanged: rerun 2026-12-20 on tests/atomic-write-sync-contract.test.mjs and tests/atomic-write-async-contract.test.mjs, 18 pass 0 fail (output /tmp/3p-staff/atomic-tmp.txt, read whole). Checklist added 2026-12-20 by the main agent: the card had none.

## Approval log

- 2026-12-18T08:12:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T08:36:02+0100 — column → todo. blocks a clean pre-push run.
- 2026-12-19T02:36:46+0100 — column → testing. test fix made and run.
- 2026-12-20T12:42:28+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both mode tests pass under TMPDIR=/tmp, rerun 18 of 18; checklist added.
