---
trdd-id: H4QT9EBW
title: The README bullet on rule installation sits under Known issues although it describes behaviour
column: complete
status: archived
created: 2026-11-18T10:33:56+0100
updated: 2026-11-19T21:39:01+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:56+0100
implementation-commits: [d63d5b9]
---

# The README bullet on rule installation sits under Known issues although it describes behaviour

## Issue

Met on 2026-11-18 (commit 3a7bfe4). The bullet "Rule installation is unconditional" in `README.md` describes how the installer treats existing copies. It replaced a bullet about a defect and kept its place under "## Known issues", where it is no issue.

## Task

Move the text to the section that describes installation, or keep under Known issues only what is a limit (an unedited copy is rewritten without a backup).

## Acceptance

- [x] "Known issues" holds only issues.

## Approval log

- 2026-11-18T10:33:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:38:57+0100 — column → dev by main-agent@3-pillars-tasks-management. README fix d63d5b9, read against the installer by the main agent
- 2026-11-19T21:38:58+0100 — column → testing by main-agent@3-pillars-tasks-management. README fix d63d5b9, read against the installer by the main agent
- 2026-11-19T21:39:00+0100 — column → ai_review by main-agent@3-pillars-tasks-management. README fix d63d5b9, read against the installer by the main agent
- 2026-11-19T21:39:01+0100 — COMPLETE by main-agent@3-pillars-tasks-management. README fix d63d5b9, read against the installer by the main agent.

## Result (2026-11-19)

d63d5b9: the Rules bullet of What SessionStart installs now carries the version and DATA-dir exception and the failed-reference rule; Known issues holds only the backup limit of an unedited copy. The exception wording was checked by the main session against scripts/install-rules.mjs:295-299 (left only when the version parses and is not older, at least one DATA dir is named, none is ours and none is gone); the no-DATA sentence already stands at README line 88. Worker report reports_dev/fast-worker/h4qt/20261119_213611+0100-report.md.
