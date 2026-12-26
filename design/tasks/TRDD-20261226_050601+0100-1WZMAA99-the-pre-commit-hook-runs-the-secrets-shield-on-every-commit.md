---
trdd-id: 1WZMAA99
title: the pre-commit hook runs the secrets shield on every commit
column: backburner
status: tasked
created: 2026-12-26T05:06:01+0100
updated: 2026-12-26T15:16:24+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T05:06:01+0100
---

# the pre-commit hook runs the secrets shield on every commit

Until 2026-12-26 git-hooks/pre-commit ended with exit 0 as soon as the Ultimate Bug Scanner found nothing, before the block that runs the secrets shield. So the shield saw only the commits that the scanner complained about. Found by the check of TRDD-JF0UYCVU, read in the hook.

## Acceptance

- [ ] the shield runs on a clean scan and its refusal stops the commit, held by a test that failed before
- [ ] a scan with a critical finding still refuses the commit, held by the same test file

## Notes

- 2026-12-26: a side effect: since the shield runs on every commit, it also scans the built programs in bin/lib, which .ubsignore leaves out because their source is scanned. Its scan of trddgrep.mjs ends as unfinished (a fixed work limit of the scanner) and refuses the commit. The janitor has issues 409 and 438 open for that. Until then a commit by hand that holds those files is refused.
- 2026-12-26: the change of git-hooks/pre-commit is not part of release 0.5.0, neither the line on a clean scan (TRDD-JF0UYCVU) nor the shield on every commit. It waits for the USER, whom the janitor asks to look at the hook.

## Approval log

- 2026-12-26T05:06:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
