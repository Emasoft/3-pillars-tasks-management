---
trdd-id: QC1CPVQ5
title: prrdgrep appends a new rule into the last rule instead of creating a new rule
column: backburner
status: tasked
created: 2026-11-03T23:02:46+0100
updated: 2026-11-03T23:03:12+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T23:02:46+0100
---

# prrdgrep appends a new rule into the last rule instead of creating a new rule

## Approval log

- 2026-11-03T23:02:46+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## USER directive

USER 2026-11-03, verbatim: "you should also improve the prrdgrep tools, since it has been reported that it enforces the addition of new rules as part of the last rule, appending it, instead of creating a new rule. modify an existing rule and create a new rule should be distinct commands of prrdgrep."

## Done when

- [ ] reproduce the reported behaviour on a fixture PRRD and locate it (file:line)
- [ ] prrdgrep has two distinct commands: one that creates a NEW rule (new bullet, next unused number, version .1, in the named section) and one that modifies an EXISTING rule (by number, bumps its version)
- [ ] neither can produce the other's effect; tests with mutations
- [ ] help text and README describe both
