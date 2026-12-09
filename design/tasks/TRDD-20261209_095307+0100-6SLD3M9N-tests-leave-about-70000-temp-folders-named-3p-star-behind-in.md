---
trdd-id: 6SLD3M9N
title: tests leave about 70000 temp folders named 3p-star behind in the user temp folder
column: backburner
status: tasked
created: 2026-12-09T09:53:07+0100
updated: 2026-12-09T09:53:07+0100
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
approval-datetime: 2026-12-09T09:53:07+0100
---

# tests leave about 70000 temp folders named 3p-star behind in the user temp folder

Tracks GitHub issue 52 (Emasoft/3-pillars-tasks-management), opened 2026-12-06 by the itermbug main agent. Reported: 59,658 top-level folders named 3p-kind-label-XXXXXX (and 10,349 newer) in os.tmpdir() on one Mac, 392 MB, from mkdtemp helpers in tests/installer.test.mjs:27, launcher-entry.test.mjs:34, launcher-node.test.mjs:19, data-bin-shim.test.mjs:22, uninstall-rules.test.mjs:24 and sqlite-data-dir.test.mjs:16. Not checked by the reporter: whether the tests remove their folders. Not yet checked by the main agent either. Fix suggested: one parent folder per test file or run, removed in an after hook that also runs when a test fails. Acceptance: after one run of each named test file the count of 3p-* folders in the temp folder is unchanged, shown by a before and after count; the 4 GB test data cap and the single-test-file rule apply. Close issue 52 after a push.

## Approval log

- 2026-12-09T09:53:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
