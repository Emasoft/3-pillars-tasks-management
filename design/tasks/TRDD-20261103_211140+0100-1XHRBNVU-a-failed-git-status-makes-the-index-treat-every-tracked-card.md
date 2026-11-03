---
trdd-id: 1XHRBNVU
title: a failed git status makes the index treat every tracked card as unchanged
column: todo
status: tasked
created: 2026-11-03T21:11:40+0100
updated: 2026-11-03T21:11:40+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:40+0100
---

# a failed git status makes the index treat every tracked card as unchanged

src/lib/pillar/freshness.ts:107-131 and :186: when `git ls-files` succeeds but `git status` fails, the catch returns an empty dirty set, so modified cards are not re-indexed (code read; trigger plausible: maxBuffer or a transient git error).

## Done when
- [ ] a git status failure falls back to stat for every file
- [ ] a test seeds the failure and proves an edited card is re-indexed
- [ ] neuter

## Approval log

- 2026-11-03T21:11:40+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
