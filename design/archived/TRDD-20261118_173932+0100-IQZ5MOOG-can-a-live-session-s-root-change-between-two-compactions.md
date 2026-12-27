---
trdd-id: IQZ5MOOG
title: can a live session's root change between two compactions
column: complete
status: archived
created: 2026-11-18T17:39:32+0100
updated: 2026-12-27T05:10:32+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T17:39:32+0100
---

# can a live session's root change between two compactions

## Issue
The handoffs mod (after increment 4 of TRDD-0AL0B4Z0) has a no-project path: a dispatch whose session root is the home folder, so no project, passes the compaction on through `passOnUnsaved`. The test `hooks/tests/handoffs.test.ts` (about line 1001) reaches that path with a pending mark only because the test kit lets the root change between two dispatches. Whether a live Claude Code session's root can change between two compactions was not looked for. Reported by the builder of increment 4 (issue 4 of its report).
## Task
Find out from the documentation chapters of the mods-expert-developer plugin, or from a throwaway probe plugin, whether `session.root` can change during a session, and record the answer with its source. If it cannot, say so in the test's comment.
## Acceptance
- [x] The answer is recorded here with its source (a chapter and section, or a probe run), and the comment above the test says it.

## Notes

2026-12-27: yes, it can change. The types that Claude Code 2.1.358 generates say of session.root: where it started, or where /cd, a change of the folder by the host or a move into a worktree took it. Read, not tried live. The comment above the test says it with this source (95f2fffc).

## Approval log

- 2026-11-18T17:39:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T05:10:32+0100 — COMPLETE by main-agent@3-pillars-tasks-management. answered from the generated types. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
