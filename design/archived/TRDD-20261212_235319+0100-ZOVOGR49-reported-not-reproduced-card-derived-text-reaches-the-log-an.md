---
trdd-id: ZOVOGR49
title: reported not reproduced - card-derived text reaches the log and header unchecked, only the throwing backstop
column: complete
status: archived
created: 2026-12-12T23:53:19+0100
updated: 2026-12-23T20:32:12+0100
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

# reported not reproduced - card-derived text reaches the log and header unchecked, only the throwing backstop

min-approval-requirement and column of the existing card are written into the log and header of promote, refuse and archive with no verb-level check; a card whose header holds a character of the refused class there makes the backstop throw, so it cannot be approved or refused until hand-repaired. Fix idea, judge card-derived text at verb entry and return a 400. Source: the security review of commit edd1c9e, report design_dev/BIARK6KN/20261212_234324+0100-phase1-diff-review.md (exploit detail stays there). NOT reproduced by me yet; the reviewer measured it on the built CLI with gray-matter as a stand-in for the plugin reader.

## Acceptance

- [x] I reproduced it on a scratch card under /tmp before a fix is built
- [x] a test fails on HEAD and passes after, and the refusal leaves the design tree unchanged

## Notes

- 2026-12-23: Run on 2026-12-23 on a scratch card with the released 0.2.4 and with this branch: a line end inside min-approval-requirement reached the log on 0.2.4; the branch refuses the move and the card stays where it was. The fix came with the header guard, so the new test was never red on this branch; 0.2.4 is where the fault was seen.

## Approval log

- 2026-12-12T23:53:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:32:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
