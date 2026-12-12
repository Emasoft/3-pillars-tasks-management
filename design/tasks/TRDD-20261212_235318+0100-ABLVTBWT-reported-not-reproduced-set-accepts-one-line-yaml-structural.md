---
trdd-id: ABLVTBWT
title: reported not reproduced - set accepts one-line YAML-structural values that make the card unparseable
column: backburner
status: tasked
created: 2026-12-12T23:53:18+0100
updated: 2026-12-13T00:15:11+0100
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

# reported not reproduced - set accepts one-line YAML-structural values that make the card unparseable

A one-line value with YAML-structural characters passes the one-line check and makes the header unparseable, so the card disappears from the board (the M8SR0Y50 symptom, through set). Fix idea, parse the candidate header with the reader options before the write and refuse on a throw (part of the header ratchet design). Source: the security review of commit edd1c9e, report design_dev/BIARK6KN/20261212_234324+0100-phase1-diff-review.md (exploit detail stays there). NOT reproduced by me yet; the reviewer measured it on the built CLI with gray-matter as a stand-in for the plugin reader.

## Acceptance

- [ ] I reproduced it on a scratch card under /tmp before a fix is built
- [ ] a test fails on HEAD and passes after, and the refusal leaves the design tree unchanged

## Notes

2026-12-13 reproduced by me on a scratch corpus: set with a lone double-quote value exits 0, then show exits 3 and lint reports UNPARSEABLE; the card drops off the board. Phase 2 needs a parse-before-write check on set.

## Approval log

- 2026-12-12T23:53:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
