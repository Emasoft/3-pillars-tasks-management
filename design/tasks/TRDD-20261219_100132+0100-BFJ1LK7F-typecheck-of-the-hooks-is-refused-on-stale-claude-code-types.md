---
trdd-id: BFJ1LK7F
title: typecheck of the hooks is refused on stale Claude Code types
column: backburner
status: tasked
created: 2026-12-19T10:01:32+0100
updated: 2026-12-19T10:01:32+0100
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

## Approval log

- 2026-12-19T10:01:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
