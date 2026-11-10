---
trdd-id: 5XA4KO31
title: Make the trddgrep, prrdgrep and specgrep CLIs accept `--` and `--opt=value`
column: complete
status: archived
created: 2026-11-09T23:06:41+0100
updated: 2026-11-10T20:02:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:06:41+0100
eht: [F5HX8ZS7]
labels: [kanbangrep, kgrep-p]
implementation-commits: [d426d1f]
---

# Make the trddgrep, prrdgrep and specgrep CLIs accept `--` and `--opt=value`

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P08.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [x] `--` ends options and `--opt=value` equals `--opt value`, for every verb
## Steps
- (1) Read the global parser (trddgrep.mjs:180-270, takeFlag) and the verb parsers.
  Gate: the report lists every parsing entry point.
- (2) Tests: `--design-dir=<d> show X`; `show -- X`; `append <id> Notes -- "- x"`; `set <id> updated -- "-x"`; and the error text for an unknown `--x=y`.
  Gate: they fail today with the A30 messages.
- (3) Implement it once, in the shared arg reader.
  Gate: the tests pass on Node 22 and 26.
- (4) Reply to the janitor session with the SHA.
  Gate: the message is sent.

## Approval log

- 2026-11-09T23:06:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-10T20:02:54+0100 — COMPLETE by main-agent@3-pillars-tasks-management. delivered in d426d1f: -- and --opt=value for every verb, 9 tests, 597/597 pass, typecheck at baseline.
