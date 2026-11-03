---
trdd-id: 39Z8EMI9
title: trddgrep append --create adds a new section after the Approval log
column: backburner
status: tasked
created: 2026-11-04T00:18:13+0100
updated: 2026-11-04T00:29:41+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-04T00:18:13+0100
---

# trddgrep append --create adds a new section after the Approval log

## Approval log

- 2026-11-04T00:18:13+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04 correction: the user in created-by, assignee, approval-judge and the MANDATE line above is the author token the CLI required (--author user); the USER issued no mandate. The project Claude minted this card from a defect the janitor session reported.

## Problem

- Reported 2026-11-04 by the janitor session: append --create always adds the new heading at the end of the file, so on a card ending with ## Approval log the new section lands below that append-only trailer (janitor TRDD-0Y3UW1NF, janitor commit 29110451). Expected: insert the new section before ## Approval log when the card has one.

## Done when

- [ ] append --create inserts the new section before ## Approval log only when the Approval log is the last section of the card, else at the end of the file (cards minted by new have the Approval log first, right after the title); a test covers both card shapes
