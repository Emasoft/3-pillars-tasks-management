---
trdd-id: WG26MB3Y
title: The common rules that every worker brief orders its worker to read live only in a gitignored file
column: complete
status: archived
created: 2026-11-18T12:48:06+0100
updated: 2026-12-27T14:11:55+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:48:06+0100
---

# The common rules that every worker brief orders its worker to read live only in a gitignored file

## Issue

`docs_dev/worker-common-rules.md` holds the rules every worker of the main session is told to read first (16 rules on 2026-11-18). The folder `docs_dev/` is gitignored, so git cannot show a change of that file or restore it, and a clean-up of the folder would remove the rules that the fixes of several TRDDs rest on: rule 15 (memory pages only by memgrep verbs) is the fix of TRDD-NCEASESC, and rule 16 (no claim of absence from a recursive grep) follows TRDD-QUU3UU8Y. The order of the USER that this plugin instructs agents by rules points the same way: rules that govern the work belong where they are versioned.

The two points for the USER about the closing of TRDD-NCEASESC have a TRDD of their own, minted in batch 20261118u (one subject per TRDD).

## Task

1. Decide where the common rules live in a tracked place of this repository (they hold absolute paths of this machine today, which a tracked file must not), and move them there with the paths made relative.
2. Point the brief template at the tracked file.
3. (Moved to the TRDD about the closing of TRDD-NCEASESC.)

## Acceptance

- [x] The rules are in a tracked file without machine paths, and a brief reads them from there.
- [x] The two points about TRDD-NCEASESC have a TRDD of their own.

## Notes

- 2026-12-26: the rules are in docs/worker-common-rules.md, without a machine path. The box stays open until a brief has read them from there.
2026-12-27: the brief of the worker that built TRDD-XHYXGIJK and others named docs/worker-common-rules.md, and reading it whole was among its first commands (2026-12-27 01:51 local time). The file is tracked and holds no path of a machine.

## Approval log

- 2026-11-18T12:48:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T14:11:55+0100 — COMPLETE by main-agent@3-pillars-tasks-management. a brief has read the rules from the tracked file. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
