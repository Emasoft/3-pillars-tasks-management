---
trdd-id: BPRFGVOV
title: publish.py writes release notes into reports so the pre-push gate scans them
column: dev
status: tasked
created: 2026-11-29T00:38:27+0100
updated: 2026-11-29T03:29:34+0100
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
approval-datetime: 2026-11-29T00:38:27+0100
---

# publish.py writes release notes into reports so the pre-push gate scans them

## Task

This repo's adapted publish.py writes the release notes to reports/publish/ (inside reports/, which this repo does not track) before its push. The pre-push hook then runs cpv-remote-validate plugin . --strict on the working tree, which scans that file; on 2026-11-29 a CPV INVISIBLE_TEXT false positive on it (CPV card TRDD-FMTALCP3) blocked the v0.2.1 push. The CPV 5.32.1 canon writes them to reports_dev/publish/ (gitignored), per the CPV session; not read here. Move this repo's release-notes path to reports_dev/publish/ and then drop the local workaround line /reports/publish/ from .git/info/exclude.

## Acceptance

- [x] publish.py writes release notes under reports_dev/publish/, with a WHY comment naming this card
- [ ] the .git/info/exclude line for /reports/publish/ is removed and a publish run leaves git status clean

## Approval log

- 2026-11-29T00:38:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-11-29 main agent: both release-notes paths in scripts/publish.py (the renderer and stage_gh_release) now point at reports_dev/publish/, which .gitignore covers (*_dev/); the /reports/publish/ line and its comment are gone from .git/info/exclude, and the old notes moved to reports_dev/main-agent/publish/. Box 2 can only be checked on the next publish run, so the card waits in dev until then.
