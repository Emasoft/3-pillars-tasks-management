---
trdd-id: 1V6YKLZ5
title: why names an external blocker when every blocker of the card is done
column: backburner
status: tasked
created: 2026-12-23T01:43:51+0100
updated: 2026-12-23T01:43:51+0100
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
approval-datetime: 2026-12-23T01:43:51+0100
---

# why names an external blocker when every blocker of the card is done

Found 2026-12-23 while looking for a blocker probe (TRDD-B0YBI1GC). On a scratch card blocked by two complete cards, trddgrep why printed that it is blocked with no locally-resolvable blocker and that its blocked-by names an external issue or a cross-project TRDD. The same text came for a missing card id. It sends the reader to look for an issue that does not exist, while the block is over.

## Acceptance

- [ ] why prints three different texts for a blocked card whose blockers are all done, are missing, or are external, and names the refs; a test holds each

## Approval log

- 2026-12-23T01:43:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
