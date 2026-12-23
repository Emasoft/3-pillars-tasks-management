---
trdd-id: ABLVTBWT
title: set accepts a one-line value that makes the card header unparseable
column: complete
status: archived
created: 2026-12-12T23:53:18+0100
updated: 2026-12-23T20:31:54+0100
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
approval-datetime: 2026-12-12T23:53:18+0100
---

# set accepts a one-line value that makes the card header unparseable

A one-line value with YAML-structural characters passes the one-line check and makes the header unparseable, so the card disappears from the board (the M8SR0Y50 symptom, through set). Fix idea, parse the candidate header with the reader options before the write and refuse on a throw (part of the header ratchet design). Source: the security review of commit edd1c9e, report design_dev/BIARK6KN/20261212_234324+0100-phase1-diff-review.md (exploit detail stays there). NOT reproduced by me yet; the reviewer measured it on the built CLI with gray-matter as a stand-in for the plugin reader.

## Acceptance

- [x] I reproduced it on a scratch card under /tmp before a fix is built
- [x] a test fails on HEAD and passes after, and the refusal leaves the design tree unchanged

## Notes

2026-12-13 reproduced by me on a scratch corpus: set with a lone double-quote value exits 0, then show exits 3 and lint reports UNPARSEABLE; the card drops off the board. Phase 2 needs a parse-before-write check on set.
- 2026-12-23: Run on 2026-12-23 on a scratch card with the released 0.2.4 and with this branch: ten one-line values that break the header are written by 0.2.4 and refused by the branch. Two more were still taken by the branch and read back as nothing; set refuses them now too. Held by tests/write-text-holes.test.mjs.

## Approval log

- 2026-12-12T23:53:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:31:54+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
