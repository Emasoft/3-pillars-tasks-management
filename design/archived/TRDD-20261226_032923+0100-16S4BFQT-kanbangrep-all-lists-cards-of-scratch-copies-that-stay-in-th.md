---
trdd-id: 16S4BFQT
title: kanbangrep --all lists cards of scratch copies that stay in the registry
column: complete
status: archived
created: 2026-12-26T03:29:23+0100
updated: 2026-12-26T06:56:20+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: manager
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T03:29:23+0100
implementation-commits: [cb32da3f, 72105d8d, 35f79b28]
---

# kanbangrep --all lists cards of scratch copies that stay in the registry

Seen on 2026-12-26: kanbangrep --all lists 483 cards of this project twice. A copy of the project under reports_dev/, made by a worker in November, stands in the registry of projects and is never dropped, and nine smaller scratch projects under reports_dev/ and tests_dev/ with it. TRDD-44VKC4GW stops new ones from being registered; the old entries need the same rule.

## Acceptance

- [x] kanbangrep --all leaves out a registered folder that would not be registered today, held by a test, and lists each card of this project once
- [x] index-verify --prune drops such an entry

## Notes

- 2026-12-26: known limit: a project with a Git work tree of its own inside a *_dev folder counts as a scratch copy when a folder above it is a Git work tree too, for example a home folder kept in Git. It is then not registered, --prune drops its entry, and a dependency on it counts as open. It is kept so, because scratch clones have a work tree of their own as well and could not be told apart. Such a project is read when it is named with --design-dir.
- 2026-12-26: tried on the real list: 788 cards of this project, none twice, and 10 scratch copies named as left out. The lookup of a dependency on another project leaves them out too: a stale copy named first could answer for the project.

## Approval log

- 2026-12-26T03:29:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T06:56:20+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
