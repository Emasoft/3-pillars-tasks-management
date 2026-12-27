---
trdd-id: 4KCOFB8H
title: a time offset written with a colon is read as another day and called UTC
column: complete
status: archived
created: 2026-12-27T00:22:16+0100
updated: 2026-12-27T07:18:16+0100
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
approval-datetime: 2026-12-27T00:22:16+0100
---

# a time offset written with a colon is read as another day and called UTC

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. updated: 2026-07-31T00:30:00+02:00 is taken as 2026-07-30, so the check on a missing checklist skips the card, and lint says that the stamp is a UTC instant with Z, which it is not.

## Design

- The day comes from the text of the header line, not from the parsed date. The finding says what is wrong: the offset has a colon.

## Acceptance

- [x] +0200 and +02:00 give the same findings but for the one on the form, whose text fits each case (Z, colon, no offset), held by a test

## Approval log

- 2026-12-27T00:22:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T07:18:16+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in d9704ac1 and 313b3f1d, held by tests that pass; not in a release yet. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
