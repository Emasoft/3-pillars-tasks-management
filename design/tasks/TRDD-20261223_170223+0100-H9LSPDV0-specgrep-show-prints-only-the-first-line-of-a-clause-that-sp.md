---
trdd-id: H9LSPDV0
title: specgrep show prints only the first line of a clause that spans several lines
column: backburner
status: tasked
created: 2026-12-23T17:02:23+0100
updated: 2026-12-23T17:30:38+0100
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
approval-datetime: 2026-12-23T17:02:23+0100
---

# specgrep show prints only the first line of a clause that spans several lines

## Problem

Seen on 2026-12-23. `specgrep --design-dir <ai-maestro>/design show 3P-ZON-05` prints one line, which ends in the middle of the sentence: "only `complete | completed | cancelled | superseded". The clause goes on for 18 more lines (483 to 501 of 3-pillars-spec.md 4.0.0). The help promises one record. A reader who trusts the output misses most of the rule, and nothing says that text was left out.

## Acceptance

- [ ] show prints the whole clause, up to the next clause, heading or end of the file, and the JSON form does too
- [ ] prrdgrep show does the same for a rule of several lines, or is shown to do it already
- [ ] a test that failed before holds each

## Approval log

- 2026-12-23T17:02:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
