---
trdd-id: MCIH9JQW
title: The probe runner of the main session ends in a traceback when nothing is seeded
column: backburner
status: tasked
created: 2026-11-18T13:34:13+0100
updated: 2026-11-18T13:34:13+0100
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

- [ ] A start with nothing seeded either runs or stops with one clear line.

## Approval log

- 2026-11-18T13:34:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
