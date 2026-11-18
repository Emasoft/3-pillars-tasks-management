---
trdd-id: MCIH9JQW
title: The probe runner of the main session ends in a traceback when nothing is seeded
column: complete
status: archived
created: 2026-11-18T13:34:13+0100
updated: 2026-11-18T14:05:02+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:34:13+0100
---

# The probe runner of the main session ends in a traceback when nothing is seeded

## Issue

From the report of the worker of the chain probes (TRDD-XHHL29MP, 2026-11-18, issue 1), not reproduced by the main session: `scripts_dev/probe-autocompact.py`, started with none of `--seed`, `--seed-dir`, `--filler` or `--flag`, fails at the commit of its temporary repository (`git commit` exits 1 with "nothing to commit") and ends in a `CalledProcessError` traceback at line 232. The worker's first start died this way before any session was launched; by its report the temporary folder of that start was not left behind (an empty search of the temporary base, not the code path, is the evidence).

## Task

Make the seed commit pass on an empty seed (an empty commit) or refuse the start with one line that says what to pass; no traceback.

## Acceptance

- [x] A start with nothing seeded either runs or stops with one clear line.

## Approval log

- 2026-11-18T13:34:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T14:05:02+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the box is met: one whole start of the probe runner with nothing seeded ran to its end after the seed commit was made to pass on an empty seed.

## Work done (2026-11-18)

REPRODUCED by the main session before the fix: the runner's own `seed()`, called with nothing seeded in a scratch repository, ends in the `CalledProcessError` traceback at line 232 (`git commit` exit 1, "nothing to commit"). FIX in `scripts_dev/probe-autocompact.py` (gitignored, so no commit holds it): the seed commit passes `--allow-empty`, with a comment that says why. AFTER: the same call returns and the scratch repository has the one commit; with one flag file seeded the commit holds that file. A WHOLE START with nothing seeded (one haiku session, the throwaway plugin `compact-probe-plugin-3`, one step) ran to its end: runner exit 0, the step answered, report `reports_dev/main-verify/MCIH9JQW/start-with-nothing-seeded.md` (read up to its transcript part; the transcript part was not read). Left behind by that start and never committed: the session's transcript folder under the configuration folder of the person, and a copy under `reports_dev/main-verify/MCIH9JQW/raw`, which holds the person's e-mail address. The cost of the session was not read.
