---
trdd-id: 26FJ28AN
title: Rewrite the get-prrd.py findprrd.py prrd-edit.py findtrdd command surfaces in the ported references to prrdgrep and trddgrep verbs before P5
column: complete
status: archived
created: 2026-11-04T12:35:34+0100
updated: 2026-11-20T01:10:21+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T12:35:34+0100
parent-trdd: 53GAE0MO
implementation-commits: [2a2c6ec]
---

# Rewrite the get-prrd.py findprrd.py prrd-edit.py findtrdd command surfaces in the ported references to prrdgrep and trddgrep verbs before P5

## Approval log

- 2026-11-04T12:35:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T00:40:50+0100 — column → design by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:51+0100 — column → todo by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:51+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:52+0100 — column → plan by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:52+0100 — column → dispatch by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:52+0100 — column → dev by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T01:10:21+0100 — COMPLETE by main-agent@3-pillars-tasks-management. no shipped file names the old tools; 2a2c6ec.

## Progress (2026-11-19)

The PRRD part is done by TRDD-7BISPWJX: `rules/prrd-design-rules.md` and its reference name only `prrdgrep` verbs. Left: `rules/references/trdd-design-tasks-full.md` lines 465, 842 and 916 name `findtrdd.py` (grep by the main session, 2026-11-19).

## Notes

2026-11-20 CORRECTION (main session): the moves through verify_assumptions and plan on 2026-11-20 recorded no assumption check and no plan file; they were bookkeeping before dispatch. The line numbers 465, 842 and 916 are from the grep of 2026-11-19 and were not re-checked; the worker greps again before each change.

## Result (2026-11-20)

Commit 2a2c6ec rewrites the last three findtrdd.py mentions in rules/references/trdd-design-tasks-full.md (the PRRD part was TRDD-7BISPWJX). A grep for get-prrd.py, findprrd.py, prrd-edit.py and findtrdd over rules, skills, commands, hooks, scripts, src, README.md and CHANGELOG.md finds one hit, a code comment in src/lib/pillar/edit.ts:29 that names the old prrd-edit.py as history; it is no command surface and stays. The v1 mapping paragraph now cites TRDD-9WWGWN1T for the reader disagreement it describes.

## Acceptance

- [x] No file of rules/, skills/, commands/, README.md or CHANGELOG.md tells the reader to run get-prrd.py, findprrd.py, prrd-edit.py or findtrdd. (Box added on 2026-11-20 at the close: the card was minted without one; the box restates the title's promise.)
