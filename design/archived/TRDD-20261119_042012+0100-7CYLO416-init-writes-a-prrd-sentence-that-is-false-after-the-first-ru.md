---
trdd-id: 7CYLO416
title: init writes a PRRD sentence that is false after the first rule, and add leaves the PRRD updated stamp
column: complete
status: archived
created: 2026-11-19T04:20:12+0100
updated: 2026-11-19T06:23:46+0100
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
approval-datetime: 2026-11-19T04:20:12+0100
implementation-commits: [0e76f09]
---

# init writes a PRRD sentence that is false after the first rule, and add leaves the PRRD updated stamp

## Issue
Seen 2026-11-19 in this repo's PRRD after 6e65c77: line 13 still reads "This PRRD holds no rules yet, so until a rule is added there are no project rules here", a fixed template string from `init` (src/lib/pillar/prrd-init.ts), while the file holds 62 rules. The frontmatter `updated: 2026-11-18T13:57:43+0100` was not touched by 62 adds either; whether `add` should bump it is not established.
## Task
Change the init template to wording that stays true after rules are added, and fix line 13 of this repo's PRRD with `prrdgrep edit`. The `updated:` question moved to TRDD-EC1W6B06.
## Acceptance
- [x] A fresh `init` PRRD carries no sentence that becomes false when a rule is added.
- [x] This repo's PRRD line 13 is corrected.
- (moved to TRDD-EC1W6B06): the frontmatter updated: question

## Approval log

- 2026-11-19T04:20:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T06:23:41+0100 — closed by main-agent@3-pillars-tasks-management: boxes 1 and 2 done in 0e76f09 (template line, PRRD line 13 and record 0 to 62, a test that fails on the old wording); box 3 moved to TRDD-EC1W6B06.
- 2026-11-19T06:23:46+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix landed in 0e76f09; the updated: question moved to TRDD-EC1W6B06.
