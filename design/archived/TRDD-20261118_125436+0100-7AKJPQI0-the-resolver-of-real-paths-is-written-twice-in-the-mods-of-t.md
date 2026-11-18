---
trdd-id: 7AKJPQI0
title: The resolver of real paths is written twice in the mods of this plugin
column: complete
status: archived
created: 2026-11-18T12:54:36+0100
updated: 2026-11-18T14:41:03+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:54:36+0100
implementation-commits: [ef5ce18]
---

# The resolver of real paths is written twice in the mods of this plugin

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 8), read by the main session: `realPathOf` in `hooks/handoffs/register.ts` is a copy of the helper of the same name in the requirements-drafts wiring, which does not export it. Both mods compare two resolved paths as exact text to tell the home folder from a project, so both must resolve the same way; two copies can drift.

## Task

Export one `realPathOf` from one module and use it in both wirings, with the tests of both mods run singly before and after.

## Acceptance

- [x] One definition, two users, and the single test files of both mods pass.

## Approval log

- 2026-11-18T12:54:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T14:41:03+0100 — COMPLETE by main-agent@3-pillars-tasks-management. The one box is met by commit ef5ce18: one `realPathOf` in `hooks/real-path.ts`, two users, and the single test files of both mods pass. The missing test of the handoffs mod for it is TRDD-WU4BZ4F6..

## Work done (2026-11-18)

DONE in commit ef5ce18 (increment 3 of TRDD-0AL0B4Z0). One exported `realPathOf` in the new module `hooks/real-path.ts`; both wirings import it and both copies are deleted. It is a module of its own and not a function of `hooks/mod-manager/files.ts`, because that file is kept as its source mod has it (TRDD-SODNXZNY). Single test files by the builder's runs, before and after the move alone: requirements-drafts 50 pass, handoffs 29 pass, both times. By the main session on the committed tree: `requirements-drafts.test.ts` 50 pass 0 fail, `handoffs.test.ts` 34 pass 0 fail, and the five other files of hooks/tests pass too; the hooks type-check exits 0. GAP, in its own TRDD-WU4BZ4F6: the tests of the handoffs mod have no link to the home folder, so a mutant of the resolver passes them and fails only the tests of the drafts mod.
