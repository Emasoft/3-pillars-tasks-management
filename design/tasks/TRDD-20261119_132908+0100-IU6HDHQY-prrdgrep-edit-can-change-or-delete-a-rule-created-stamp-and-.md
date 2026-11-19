---
trdd-id: IU6HDHQY
title: prrdgrep edit can change or delete a rule created stamp and leaves updated unchanged when the version moves
column: todo
status: tasked
created: 2026-11-19T13:29:08+0100
updated: 2026-11-19T13:29:08+0100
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
approval-datetime: 2026-11-19T13:29:08+0100
---

# prrdgrep edit can change or delete a rule created stamp and leaves updated unchanged when the version moves

## Issue
Found by the spike TRDD-J6NRZ9NE on 2026-11-19 (scratch PRRD, this repo build dist/prrdgrep.mjs, one run per case). `prrdgrep edit S1.3 --expect created:2026-11-19T13:20:36+0100 --replace created:2020-01-01T00:00:00+0100` exits 0 and rewrites the created stamp of the rule metadata block (TRDD-4JWNJQEE); edit can also delete either stamp, and lint stays clean. A text and version change from S1.1 to S1.2 leaves updated unchanged. `set` keeps created write-once and moves updated (src/lib/pillar/prrd-meta.ts, about lines 320-322; src/lib/pillar/cli.ts, about line 896), so only edit breaks the two properties. Cause, by the spike reading: runPillarEdit (src/lib/pillar/cli.ts, about line 1101) gives a PRRD only the highest-rule-number hook as deriveEdits, and the pre-write gate (src/lib/pillar/edit-guard.ts) checks the stamp format only, never the previous line against the next.

## Task
Make edit keep created fixed and move updated whenever a rule version rises, in the same locked write as the edit. Decide, and record here with the reason, whether updated is stamped by a deriveEdits hook (the pattern of the highest-rule-number record) or the edit is refused until the caller changes it.

## Acceptance
- [ ] edit refuses a write that changes or removes created on a rule whose block already holds it, with a message that names the write-once rule.
- [ ] edit refuses a write that removes updated from a block.
- [ ] When edit raises a rule version, updated holds the time of that write afterwards.
- [ ] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T13:29:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
