---
trdd-id: 75L8JKD6
title: the plugin passes the newest strict validator
column: backburner
status: tasked
created: 2026-12-26T14:02:36+0100
updated: 2026-12-27T09:31:56+0100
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
approval-datetime: 2026-12-26T14:02:36+0100
---

# the plugin passes the newest strict validator

publish.py pins the validator at 5.32.1; the newest is 5.39.8. Tried on the release tree on 2026-12-26: 1 critical, 12 major, 27 minor, 21 nit. Looked at: the critical and most of the major findings are texts of tests and archived TRDDs, and the comments that name the globals of the web page. One is about our code: the tool.check hook of hooks/permission-mode has no catch, so when it fails the verdict of Claude Code stands and the mode is not switched; decide whether that is right, and say so in the code. The minor ones hold unused imports and needless escapes. The pipeline files git-hooks/pre-push and cliff.toml differ from the canon of that version.

## Acceptance

- [ ] each critical and major finding is fixed in our code, or reported to the validator as false with its line
- [ ] publish.py pins the newest version, and the strict run and the preflight are clean with it

## Notes

2026-12-27, tried on the code after 0.5.0 (8a2e2f44) with 5.39.8: 2 critical, 12 major, 30 minor, 19 nit. One critical and six majors are texts of an archived TRDD and of tests or the comment that names the globals of the page; the other critical is a regex that names bash after a bar, spelled anew for the next release. The major on permission-mode is a hook without a catch. The pinned 5.32.1 reported two criticals of that regex kind, which would have stopped the next publish.

## Approval log

- 2026-12-26T14:02:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
