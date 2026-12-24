---
trdd-id: 3LAZBIQV
title: the derived-flag refusal message says the finding could never be repaired although a claim removal clears it
column: complete
status: archived
created: 2026-12-10T18:33:28+0100
updated: 2026-12-24T01:33:23+0100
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
approval-datetime: 2026-12-10T18:33:28+0100
---

# the derived-flag refusal message says the finding could never be repaired although a claim removal clears it

Found 2026-12-10 after TRDD-7V7UDHSD. The message of derivedFlagGateRefusal in src/lib/trdd-store.ts (line 1658) says DERIVED-FLAG-MISSING could never be repaired afterwards. That overstates it: while the claiming card is open, removing its claim clears the finding, and a second claim also clears it. Reword the message and its doc comment, rebuild, keep the single test file green.

## Notes

- 2026-12-23 main agent: TRDD-7V7UDHSD is archived; two of its open points belong here: this message, and the untested case of one card that lists the same child in both eht and npt.

## Evidence

- 2026-12-24: the message names both ways that can still clear the finding, each on an open card: the parent drops the TRDD, which loses the link, or a second one lists it too, which names a parent it does not have. The comment over the function says the same, and tests/move-derived-flag-gate.test.mjs holds the sentence and takes both ways. It also gives the command as it can be run. A child that one parent lists in both npt and eht is tried in tests/derived-lists.test.mjs: no way to finish it leaves the finding.

## Acceptance

- [x] the message and the comment say what can still clear the finding, held by tests/move-derived-flag-gate.test.mjs

## Approval log

- 2026-12-10T18:33:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T01:33:23+0100 — COMPLETE by main-agent@3-pillars-tasks-management. held by tests of its own; the review's findings are fixed in fcb595c9.
