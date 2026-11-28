---
trdd-id: 3CCGUB44
title: reports folder is gitignored although the reports rule says it is tracked
column: complete
status: archived
created: 2026-11-27T10:13:28+0100
updated: 2026-11-28T07:29:18+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-27T10:13:28+0100
implementation-commits: [47265a6]
---

# reports folder is gitignored although the reports rule says it is tracked

The tracked .gitignore line 3 ignores reports/, while the reports-and-memory rule says reports/ is git-tracked (final, sanitized reports) and reports_dev/ is the ignored one. Kept ignored for the first public release of TRDD-P3A58658 so nothing unreviewed ships. Decide: track reports/ and sanitize each report before commit, or record why this project keeps it ignored.

## Approval log

- 2026-11-27T10:13:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28T07:29:18+0100 — COMPLETE by main-agent@3-pillars-tasks-management. reports/ is tracked and starts empty; its 54 earlier files are under reports_dev/ at the same paths (47265a6).

## Notes

2026-11-28 main agent DECISION (USER order 2026-11-28: decide the remaining issues on verified facts): track reports/, as the reports-and-memory rule requires. To keep anything unreviewed out of the public repo, every file now under reports/ moves first to the same relative path under reports_dev/ (gitignored, kept), so reports/ starts empty; the ignore line goes; from then on only sanitized final reports are committed, staged by name, each after sanitize-reports. Done after the dist/ to bin/lib move commits, in the .gitignore increment.
2026-11-28 main agent: 54 of the 56 files under reports/ were moved to reports_dev/ at the same relative path (the 2 left are .DS_Store files, ignored by the .DS_Store rule), and the reports/ line left .gitignore. A card that cites reports/<path> for an older report finds it at reports_dev/<path>; reports/ now holds only final reports, sanitized before commit.

## Acceptance

- [x] .gitignore no longer ignores reports/: git check-ignore -v reports/x.md prints nothing, exit 1 (47265a6).
- [x] No unreviewed file can be staged from reports/: the 54 earlier files are at the same paths under reports_dev/, checked against the pre-move list of 56; only 2 ignored .DS_Store files remain; git ls-files reports lists 0 files.
