---
trdd-id: C5Z9R584
title: reported not reproduced - a non-string reason passes the unsafe-text check and then throws after the move
column: complete
status: archived
created: 2026-12-12T23:53:19+0100
updated: 2026-12-23T20:32:06+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-12T23:53:19+0100
---

# reported not reproduced - a non-string reason passes the unsafe-text check and then throws after the move

refuseUnsafe judges String(text) while the log writers call reasonTail(text) with no String(), so a non-string reason, note or rationale throws a TypeError after moveZone in promote and archive, the card stays moved and every retry hits the zone guard. Pre-existing, hidden by the new check. Fix idea, a typeof string check at verb entry. Source: the security review of commit edd1c9e, report design_dev/BIARK6KN/20261212_234324+0100-phase1-diff-review.md (exploit detail stays there). NOT reproduced by me yet; the reviewer measured it on the built CLI with gray-matter as a stand-in for the plugin reader.

## Acceptance

- [x] I reproduced it on a scratch card under /tmp before a fix is built
- [x] a test fails on HEAD and passes after, and the refusal leaves the design tree unchanged

## Notes

- 2026-12-23: reproduced through the library: promoteTrdd with a number as rationale threw. Every verb now returns a 400 before any move. The test failed before the change and passes now.

## Approval log

- 2026-12-12T23:53:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:32:06+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
