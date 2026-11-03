---
trdd-id: H4MWHRP0
title: user-scope rules and skills require a PRRD before rules specs or TRDDs but forbid creating one without user requirements
column: backburner
status: tasked
created: 2026-11-03T23:08:01+0100
updated: 2026-11-03T23:08:21+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T23:08:01+0100
---

# user-scope rules and skills require a PRRD before rules specs or TRDDs but forbid creating one without user requirements

## Approval log

- 2026-11-03T23:08:01+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## USER directive

USER 2026-11-03, verbatim: "also the current rules and skills instlled at user scope are producing a catch-22 type of blocking loop, since they require an existing prrd.md to create new rules or to apply them converting in specs and in TRDDs, but at the same time they forbid to create a prrd.md without having fixed requirements first from the user. the agents are stuck in the loop and remain idle."

## Done when

- [ ] every rule, reference and skill text that requires an existing PRRD, and every text that forbids creating one, is located (file:line and the repo that ships it)
- [ ] a bootstrap path exists that no rule forbids: an agent can create a PRRD with no golden rules, so work never waits on a PRRD that does not exist
- [ ] the fix lands in the repo that ships each file, not only in the installed copy
- [ ] verified by a fresh session with no PRRD that is not left idle
