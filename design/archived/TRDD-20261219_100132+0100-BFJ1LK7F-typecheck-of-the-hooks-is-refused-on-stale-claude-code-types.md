---
trdd-id: BFJ1LK7F
title: typecheck of the hooks is refused on stale Claude Code types
column: complete
status: archived
created: 2026-12-19T10:01:32+0100
updated: 2026-12-25T19:31:39+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-19T10:01:32+0100
---

# typecheck of the hooks is refused on stale Claude Code types

2026-12-19: npm run typecheck:hooks exits 3 with: types written by Claude Code 2.1.337, installed 2.1.353 (types folder .claude-plugin/types). So no hooks code is type-checked until the types are regenerated. Found while changing hooks/tests/logic.test.ts. Not probed: how the types are regenerated (scripts/typecheck-hooks.mjs not read). Linked: TRDD-IEYM490T.

## Notes

- 2026-12-19 read scripts/typecheck-hooks.mjs (lines 1-30, 84-100): the refusal is by design. Claude Code writes .claude-plugin/types only on an interactive load of the plugin; the command refuses types of another version than claude --version (exit 3), because checking against them proves nothing. So the remedy is an interactive load of this plugin under Claude Code 2.1.353, e.g. /reload-plugins --force typed by the user; an agent cannot type it. Until then no hooks code is type-checked, and the processor-time edit reverted in ccbb302 was never checked. Not a defect of the script; a gap in the release routine: run the hooks typecheck after a reload, before publishing.

## Evidence

- 2026-12-25: scripts/typecheck-hooks.mjs runs with the types of the installed Claude Code: 0 error lines, 52 of 52 files checked.

## Acceptance

- [x] what this TRDD asks for is there

## Approval log

- 2026-12-19T10:01:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:31:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the types are current. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
