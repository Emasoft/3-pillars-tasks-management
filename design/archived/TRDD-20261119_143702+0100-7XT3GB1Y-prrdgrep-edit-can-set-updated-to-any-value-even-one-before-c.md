---
trdd-id: 7XT3GB1Y
title: prrdgrep edit can set updated to any value even one before created
column: complete
status: archived
created: 2026-11-19T14:37:02+0100
updated: 2026-11-19T15:30:11+0100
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
implementation-commits: [7dd9d41]
---

# prrdgrep edit can set updated to any value even one before created

## Issue
Found on 2026-11-19 by the review of the TRDD-IU6HDHQY fix (f968365). Its gate refuses a changed or removed created and a removed updated, but not a changed updated: an edit that names its own updated keeps it (pinned by a test in tests/prrd-add-edit.test.mjs that keeps updated:2021-02-03T04:05:06+0100 on a version raise), and an edit at the same version can set updated to any value, one earlier than created included. So the commit message of f968365 ("a caller cannot forget or make up the stamp") and the Decision line of TRDD-IU6HDHQY ("the time comes from the tool, not from the caller") overstate what was built. That card is archived and frozen, so the correction is recorded here.

## Task
Decide whether edit may set updated by hand at all, and at least refuse an updated earlier than the created of the same block; record the decision and its reason here. The open USER question D1 of TRDD-4JWNJQEE (which change moves updated) is not decided here.

## Acceptance
- [x] edit refuses an updated earlier than the created of the same block.
- [x] The card records whether a caller-named updated stays legal, and why.
- [x] One test per case, each failing on the code before the fix (the five refusal cases named in the Decision evidence note; the guards there pass on HEAD by design).

## Approval log

- 2026-11-19T14:37:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T15:00:57+0100 — column → todo by main-agent@3-pillars-tasks-management. fix dispatched
- 2026-11-19T15:00:58+0100 — column → dev by main-agent@3-pillars-tasks-management. fix dispatched
- 2026-11-19T15:30:11+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix landed in 7dd9d41; full suite 722/722.

## Decision

2026-11-19, main session: a caller-named updated stays legal, because repairs and imports need it and tests/prrd-add-edit.test.mjs pins a forward caller-named value. But updated never precedes created in the same block. Reason: the stamps are the rule's history, and a writer must not be able to forge a past that did not happen. Done in src/lib/pillar/prrd-meta.ts: metaViolations flags updated earlier than created (lint and every writer). Instants compared, not strings. REVISED the same day by the main session: a first version also refused an updated that moves backward (forward-only); it was tried and dropped, because it made a too-late updated unrepairable by any verb (a repair needs a caller-named updated) and collided with the two clock stamps (set of another key, the version-raise stamp of edit) whenever the old updated lay in the future. Still OPEN after this fix: a caller can set updated to any value at or after created, the far future included; which change moves updated stays open as D1 of TRDD-4JWNJQEE. Side effect: add --meta updated:<past> alone is now refused, since add stamps created with the clock, so an import names created too (said in the add help text); the test that pinned it now types created and a later updated, and a new test pins the refusal.
Review finding 2026-11-19, now moot: the forward-only gate made a rule with a future updated unrevisable by edit; dropping forward-only removed it. Two regression guards (version-raising edit, and set of another key, on a rule whose updated is later than now) pass on HEAD too: they are not fail-before evidence and are kept out of box 3.
Review follow-up 2026-11-19: tests added in tests/prrd-meta-block.test.mjs for set (updated earlier than created refused) and for a line already carrying updated earlier than created (any edit refused until a valid pair is named); the rules text says so.
Box 3 evidence 2026-11-19 (final tree vs HEAD dist/prrdgrep.mjs, 5 new refusal tests fail on HEAD and pass now): add-edit 'edit naming an updated earlier than the created'; meta-block 'lint and validate report an updated earlier than the created', 'set of updated to an instant earlier than created is refused', 'a line with an updated earlier than created is refused for any edit until...', 'add with an updated typed by --meta that is earlier than the created it stamps is refused'. Pass on HEAD too, so NOT fail-before evidence: the backward-repair edit, the version-raising edit and the set of another key on a rule whose updated is later than now, the created+updated --meta add, and the updated-equals-created lint case. Box 3 is ticked for the five refusal cases only.
Link 2026-11-19: the same check means a clock-stamped updated that is earlier than a FUTURE created is refused; that interaction is the subject of TRDD-4V38JD1B and is not tested here.

## Result

2026-11-19 — landed in 7dd9d41: metaViolations refuses an updated earlier than the created of the same block (lint and every writer). Full suite on that tree 722/722, exit 0, run by the main session; the repo PRRD lints clean with dist/prrdgrep.mjs. Still open, by decision: an updated at or after created (the far future included) is accepted, and which change moves updated is USER question D1 of TRDD-4JWNJQEE; the future-created case is TRDD-4V38JD1B.
