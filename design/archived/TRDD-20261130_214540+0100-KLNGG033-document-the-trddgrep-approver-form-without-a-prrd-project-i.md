---
trdd-id: KLNGG033
title: Document the trddgrep approver form without a PRRD project ID
column: complete
status: archived
created: 2026-11-30T21:45:40+0100
updated: 2026-12-25T19:31:15+0100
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
approval-datetime: 2026-11-30T21:45:40+0100
---

# Document the trddgrep approver form without a PRRD project ID

Issue: https://github.com/Emasoft/3-pillars-tasks-management/issues/42

The README-only change was committed locally in 1f574aac712ddb53cf9a85d4fb5af94ee6879329 and is not published. Document the explicit self-declared `--approver` syntax when no project ID is declared, consistent with `src/lib/trdd-identity.ts:23–64`. Do not change identity policy or archived records.

## Acceptance
- [x] Local README explains the explicit approver form when no project ID is declared.
- [x] Verify the README explanation ships in a release.

## Evidence

- 2026-12-25: README.md of v0.4.0, line 51, says how an approver is written without a project ID.

## Approval log

- 2026-11-30T21:45:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:31:15+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
