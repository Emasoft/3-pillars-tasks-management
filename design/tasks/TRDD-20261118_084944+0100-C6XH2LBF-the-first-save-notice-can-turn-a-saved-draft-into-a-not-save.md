---
trdd-id: C6XH2LBF
title: The first-save notice can turn a saved draft into a Not saved toast
column: backburner
status: tasked
created: 2026-11-18T08:49:44+0100
updated: 2026-11-18T08:58:34+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:44+0100
---

# The first-save notice can turn a saved draft into a Not saved toast

## Issue

In `saveDraft` (hooks/requirements-drafts/register.ts, commit 7e14520) the draft is written first; then come the saved toast and `tellFirstSave`. Its two store calls have their own catch. The masked log call between them, and the toast, are not guarded: a throw there reaches the catch of `trySave`, which toasts "Not saved" and leaves the row without its saved mark although the file is on disk. By the builder's report a refused `$.ui.log` is dropped by the test kit and does not throw; the real engine was not exercised. Accepted as a residual risk on TRDD-4CMN5E0B.

## Task

Either prove on the real engine that these calls cannot throw into the mod, or guard everything after the write so that a saved draft always ends as saved, with a test that fails without the guard.

## Acceptance

- [ ] After the write no path leads to "Not saved", shown by a test or by a recorded live run.

## Approval log

- 2026-11-18T08:49:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:34+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
