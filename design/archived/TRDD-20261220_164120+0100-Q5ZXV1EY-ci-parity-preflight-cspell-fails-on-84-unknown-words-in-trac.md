---
trdd-id: Q5ZXV1EY
title: CI-parity preflight cspell fails on 84 unknown words in tracked files
column: complete
status: archived
created: 2026-12-20T16:41:20+0100
updated: 2026-12-20T16:43:38+0100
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
approval-datetime: 2026-12-20T16:41:20+0100
---

# CI-parity preflight cspell fails on 84 unknown words in tracked files

Found 2026-12-20 by running the preflight alone (uvx cpv-remote-validate ci-preflight, pinned v5.32.1): cspell reports unknown words in hooks/design-guard/logic.ts (program names such as osascript, nohup, rscript), tests (test-local identifiers) and two rule files (verbatim user quotes with typos). The words go into .cspell.json words, sorted. Acceptance: cspell over the tracked files reports no error.

## Acceptance

- [x] cspell reports no error on the tracked files: measured, the preflight run alone ended PARITY-CLEAN (FAIL 0, PASS 12) after 85 words were added to .cspell.json

## Approval log

- 2026-12-20T16:41:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T16:43:38+0100 — COMPLETE by main-agent@3-pillars-tasks-management. preflight alone is PARITY-CLEAN, measured; box written by me this session.
