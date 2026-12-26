---
trdd-id: XRUHNU23
title: A grep with a bounded repeat window failed with exceeds complexity limits
column: complete
status: archived
created: 2026-11-18T09:11:26+0100
updated: 2026-12-26T05:49:58+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T09:11:26+0100
implementation-commits: [ccc10f95]
---

# A grep with a bounded repeat window failed with exceeds complexity limits

## Issue

On 2026-11-18 the main session ran `grep -a -n -o` with a pattern of the form `.\{0,200\}<phrase>.\{0,260\}` on a card file, to print the surroundings of a phrase inside one line of about 2200 characters. It failed with "ugrep: error: error at position 100 ... exceeds complexity limits" and exit 2 (the `grep` of this shell is ugrep). A second pattern with `.\{0,300\}` failed the same way. The session then used `awk` with `index` and `substr`, which worked.

## Task

Write down the working way to print the surroundings of a phrase inside one very long line (card lines of 2000 characters and more are common in this corpus), so that a later session does not retry the failing form.

## Acceptance

- [x] The working command is in a place a session reads before it edits cards.

## Notes

- 2026-12-26: rule 4 of docs/worker-common-rules.md, which binds the main session too, gives a form with awk that also finds a phrase with a backslash.

## Approval log

- 2026-11-18T09:11:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:49:58+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
