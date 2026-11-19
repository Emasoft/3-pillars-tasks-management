---
trdd-id: 7XT3GB1Y
title: prrdgrep edit can set updated to any value even one before created
column: backburner
status: tasked
created: 2026-11-19T14:37:02+0100
updated: 2026-11-19T14:37:02+0100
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
approval-datetime: 2026-11-19T14:37:02+0100
---

# prrdgrep edit can set updated to any value even one before created

## Issue
Found on 2026-11-19 by the review of the TRDD-IU6HDHQY fix (f968365). Its gate refuses a changed or removed created and a removed updated, but not a changed updated: an edit that names its own updated keeps it (pinned by a test in tests/prrd-add-edit.test.mjs that keeps updated:2021-02-03T04:05:06+0100 on a version raise), and an edit at the same version can set updated to any value, one earlier than created included. So the commit message of f968365 ("a caller cannot forget or make up the stamp") and the Decision line of TRDD-IU6HDHQY ("the time comes from the tool, not from the caller") overstate what was built. That card is archived and frozen, so the correction is recorded here.

## Task
Decide whether edit may set updated by hand at all, and at least refuse an updated earlier than the created of the same block; record the decision and its reason here. The open USER question D1 of TRDD-4JWNJQEE (which change moves updated) is not decided here.

## Acceptance
- [ ] edit refuses an updated earlier than the created of the same block.
- [ ] The card records whether a caller-named updated stays legal, and why.
- [ ] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T14:37:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
