---
trdd-id: JZQEFPO2
title: A comment in the Python test file cites a test file that does not exist
column: complete
status: archived
created: 2026-11-18T10:09:30+0100
updated: 2026-11-19T21:36:53+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:09:30+0100
implementation-commits: [8ed633f]
---

# A comment in the Python test file cites a test file that does not exist

## Issue

Met on 2026-11-18 while building increment 4 of TRDD-4CMN5E0B (commit 9827711). `tests/test_requirements_drafts.py` line 165 says a path is built from `tmp_path` "so the source holds no literal absolute path (tests/test_no_absolute_paths.py)". No file of that name exists in this repository (checked by the main session with `find`: 0 files; `tests/` holds one Python file). The comment came with the port from the mods plugin, where that test exists.

## Task

Reword the comment so it names no file of another repository, or port the check it names if the USER wants it here.

## Acceptance

- [x] The comment names nothing that is not in this repository.

## Approval log

- 2026-11-18T10:09:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:36:51+0100 — column → dev by main-agent@3-pillars-tasks-management. comment fix 8ed633f, file 31 passed, diff read by the main agent
- 2026-11-19T21:36:52+0100 — column → testing by main-agent@3-pillars-tasks-management. comment fix 8ed633f, file 31 passed, diff read by the main agent
- 2026-11-19T21:36:52+0100 — column → ai_review by main-agent@3-pillars-tasks-management. comment fix 8ed633f, file 31 passed, diff read by the main agent
- 2026-11-19T21:36:53+0100 — COMPLETE by main-agent@3-pillars-tasks-management. comment fix 8ed633f, file 31 passed, diff read by the main agent.

## Result (2026-11-19)

8ed633f: the comment at line 165 keeps its reason and drops the citation of tests/test_no_absolute_paths.py; a grep for test_no_ and mods-expert in the file finds nothing (main session). The other mentions of the mod in the file name this plugin's own ported requirements-drafts mod, which is in this repository. File alone: 31 passed by the worker report (bare pytest on PATH, Python 3.13); the run left tests/__pycache__, removed by the main session as a cache.
