---
trdd-id: Q0AVK8RH
title: One Python test writes its probe under TMPDIR or tmp instead of tmp_path
column: complete
status: archived
created: 2026-11-18T10:09:30+0100
updated: 2026-12-26T05:50:08+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:09:30+0100
implementation-commits: [ccc10f95]
---

# One Python test writes its probe under TMPDIR or tmp instead of tmp_path

## Issue

Met on 2026-11-18 while building increment 4 of TRDD-4CMN5E0B (commit 9827711). `test_mod_copy_matches_logic_ts` in `tests/test_requirements_drafts.py` (line 377) makes its probe folder with `tempfile.TemporaryDirectory(dir=Path(os.environ.get("TMPDIR", "/tmp")))` and passes the literal `/p` as a project. Every other test of the file writes under pytest's `tmp_path`. The helper `_draft` has the literal default `/proj/a`. Read in source by the main session. The test is older than increment 4 and was left as it was (the brief listed it as unchanged).

## Task

Give the test the `tmp_path` argument and build its paths from it, as the other tests do. Decide whether the default of `_draft` stays (it is stored text, never a folder that is opened).

## Acceptance

- [x] The test writes only under `tmp_path`; the file passes, run alone.

## Notes

- 2026-12-26: the draft and its project path lie under tmp_path.

## Approval log

- 2026-11-18T10:09:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:50:08+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
