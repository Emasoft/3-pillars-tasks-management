---
trdd-id: D70AP7A0
title: a two-word trddgrep search silently drops every word after the first
column: backburner
status: tasked
created: 2026-11-03T22:49:19+0100
updated: 2026-11-03T23:03:23+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T22:49:19+0100
---

# a two-word trddgrep search silently drops every word after the first

## Approval log

- 2026-11-03T22:49:19+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Finding

Measured 2026-11-03 at 1015439 (worker run): trddgrep zzzz probe searches only /zzzz/i and ignores probe, exit 0. A multi-word search is how agents look cards up, so the second word being dropped silently returns matches the caller did not ask for.

## Done when

- [x] decide: join the words as one phrase, AND them, or refuse more than one pattern (exit 2)
- [ ] implement and pin with a test, with a mutation
- [ ] the help text says which
Decided 2026-11-03 under the USER directive "fix all the tools issues.": the words of a multi-word search are joined into one pattern, as prrdgrep and specgrep already do (it only widens the match).
