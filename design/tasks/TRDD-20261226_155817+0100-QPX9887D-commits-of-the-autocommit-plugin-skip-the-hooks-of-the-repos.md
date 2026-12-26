---
trdd-id: QPX9887D
title: commits of the autocommit plugin skip the hooks of the repository
column: backburner
status: tasked
created: 2026-12-26T15:58:17+0100
updated: 2026-12-26T17:43:26+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T15:58:17+0100
---

# commits of the autocommit plugin skip the hooks of the repository

On 2026-12-26 a commit by hand of hooks/design-guard/logic.ts was refused by UBS for ten critical findings. The same file at c5574704 has nine of them, and that commit was made by the janitor's auto-commit. Its source says that it runs the hooks of the repository and never skips them, so the reason is not known. One idea, not tested: it commits through an index of its own, and the scanner may look at the usual one and find nothing staged.

## Acceptance

- [ ] the cause is shown by a trial in a scratch repository, and an issue is filed in the repository that owns the fault
- [ ] the files that auto-commits brought into this branch are scanned before the release

## Notes

2026-12-26, the cause, and a correction: the commits carry the trailer of the third-party plugin claude-autocommit 1.1.0, not of the janitor. Its README says that Claude Code starts the git commands of a mod with the hooks of the repository turned off. So neither the bug scanner nor the secrets shield ran on them. A trial ruled the first idea out: a private index gives the same nine findings. The plugin is not of this owner, so no issue is filed there. Whether to pause it here is for the USER; until then every release commit goes through the scanner as a whole, in the release clone.
2026-12-26: the USER ordered to fix the reported defects. The repository has the opt-out file of the plugin now, .no-auto-commit, not tracked and named in .git/info/exclude, so autocommit leaves it alone; the janitor's own auto-commit honours the same file. All code of 0.5.0 was scanned as a whole before the release: 0 critical, no secret.

## Approval log

- 2026-12-26T15:58:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
