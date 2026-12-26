---
trdd-id: LBC3ECQC
title: Two global rules contradict the design_dev folder of golden rule 69
column: complete
status: archived
created: 2026-12-07T04:31:13+0100
updated: 2026-12-25T19:13:05+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T04:31:13+0100
---

# Two global rules contradict the design_dev folder of golden rule 69

Golden rule 69 lets a subagent save design drafts in design_dev. The global rule reports-and-memory says design is tracked with no design_dev (USER, 2026-10-29), and plans-in-design-folder says no folder ending in _dev is the home of a plan. Both files are outside this project, so the USER decides on the edit.

## Acceptance

- [x] both global rules agree with golden rule 69, or the USER declined the edit

## Notes

- USER, 2026-12-07, verbatim: "design is tracked (project scoped) while design_dev is gitignored (local scoped), as with all *_dev folders." This confirms the folder; it does not order the edit of the global rules.
- 2026-12-07: the USER said "yes to all"; both global rules are updated.

## Evidence

- 2026-12-25: both global rule files name design_dev/ in the way of golden rule 69 (reports-and-memory.md, plans-in-design-folder.md).

## Approval log

- 2026-12-07T04:31:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:13:05+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
