---
trdd-id: 8SS45TUA
title: No ruff configuration and the two Python files are not format clean
column: complete
status: archived
created: 2026-11-18T10:09:31+0100
updated: 2026-12-26T05:50:17+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:09:31+0100
implementation-commits: [ccc10f95]
---

# No ruff configuration and the two Python files are not format clean

## Issue

Met on 2026-11-18 while building increment 4 of TRDD-4CMN5E0B (commit 9827711). This repository has no `ruff.toml`, `.ruff.toml` or `pyproject.toml` (checked by the main session with `find` at the top level: 0 files). By the builder's report, not rerun by the main session: `ruff format --check` fails on `skills/mods-requirements-drafts-list/scripts/drafts.py` and on `tests/test_requirements_drafts.py` at the default line length, before and after the change; with `--line-length 120` the test file is clean and drafts.py has one hunk at line 190 (`since_date`); `ruff check` reports one finding, UP018 at `tests/test_requirements_drafts.py` line 146 (`q(str())`). All three are older than increment 4. A ruff run without `--no-cache` writes a `.ruff_cache/` folder into the repository (it is ignored by git).

## Task

Decide the line length of the Python files of this plugin and write it down in one configuration file; make the two files clean under it; say in the brief template that ruff is run with `--no-cache`.

## Acceptance

- [x] One ruff configuration exists; `ruff check` and `ruff format --check` are clean on both files; the test file passes, run alone.

## Notes

- 2026-12-26: .ruff.toml is the one configuration; both files are clean under check and format, and the test file passes.

## Approval log

- 2026-11-18T10:09:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:50:17+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
