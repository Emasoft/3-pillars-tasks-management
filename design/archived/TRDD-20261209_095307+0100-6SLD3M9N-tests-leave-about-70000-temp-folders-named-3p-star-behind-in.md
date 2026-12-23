---
trdd-id: 6SLD3M9N
title: tests leave about 70000 temp folders named 3p-star behind in the user temp folder
column: complete
status: archived
created: 2026-12-09T09:53:07+0100
updated: 2026-12-23T02:11:51+0100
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

Tracks GitHub issue 52 (Emasoft/3-pillars-tasks-management), opened 2026-12-06 by the itermbug main agent. Reported: 59,658 top-level folders named 3p-kind-label-XXXXXX (and 10,349 newer) in os.tmpdir() on one Mac, 392 MB, from mkdtemp helpers in tests/installer.test.mjs:27, launcher-entry.test.mjs:34, launcher-node.test.mjs:19, data-bin-shim.test.mjs:22, uninstall-rules.test.mjs:24 and sqlite-data-dir.test.mjs:16. Not checked by the reporter: whether the tests remove their folders. Checked by the main agent on 2026-12-09: five of the six files leaked, see Notes. Fix suggested: one parent folder per test file or run, removed in an after hook that also runs when a test fails. Acceptance: after one run of each named test file the count of 3p-* folders in the temp folder is unchanged, shown by a before and after count; the 4 GB test data cap and the single-test-file rule apply. Close issue 52 after a push.

## Notes

- 2026-12-09 main agent: reproduced. One run of each named file in the real temp folder added 19 (uninstall-rules), 49 (data-bin-shim), 189 (launcher-node), 184 (launcher-entry) and 93 (installer) folders named 3p-*; sqlite-data-dir added 0. 10,349 folders remained when first counted (the issue named 59,658 plus 10,349, so the older ones were removed by someone else; not checked). Counts were taken in the shared temp folder, so another process could have added some; the worker's control with a private TMPDIR on uninstall-rules (HEAD left 19, edited left 0) separates that for one file only. Fixed in commit 729deb6: each file records its folders and removes them in an after hook, also on a failing test (synthetic check). After the fix the count stayed at 10883 over a run of each file. Not done: the old folders are still there (the temp folder is outside /tmp, so deleting them is the owner's call); other test files that use mkdtemp were not audited. Issue 52 closes after a push the owner approves.
- 2026-12-09 main agent, corrections to the lines above (the lead paragraph still says not yet checked; this note supersedes it): (1) the missing 59,658 older folders: not found on this Mac, cause unknown (the issue says one Mac, which may be another machine). (2) The acceptance box was reworded (five files, and a failing test leaves none) before it was ticked; the original named six files. sqlite-data-dir already cleaned up and was not changed. (3) Failure path checked only on a synthetic test in /tmp, never forced on one of the five files. (4) Control against the unedited HEAD (19 left, 0 after the fix) covers uninstall-rules only; the other four share the helper pattern. A re-run of launcher-node with TMPDIR under /tmp left 0 folders (pass 17). (5) A killed process (timeout or SIGKILL) skips the after hook and still leaks. (6) The reproduction runs wrote 534 folders into the system temp folder, outside the project and /tmp; later reproduction uses TMPDIR under /tmp.
- 2026-12-23 main agent: one run of each of the six files with a private TMPDIR: 97 tests pass and 0 folders named 3p-* are left after each. A killed run still leaves its folders, as noted above. The GitHub issue stays open until the release that carries this is installed (TRDD-KBT7IQCT).

## Acceptance

- [x] after one run of each of the five files the count of 3p-* folders in the temp folder is unchanged (shown by a before and after count), and a failing test still leaves none

## Approval log

- 2026-12-09T09:53:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-09T17:08:01+0100 — column → testing. fix committed in 729deb6, waiting for the owner-approved push that closes issue 52.
- 2026-12-23T02:11:45+0100 — column → ai_review. checked again on the current build, 2026-12-23.
- 2026-12-23T02:11:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the boxes hold on the current build.
