---
trdd-id: QYWKYZM0
title: The changelog of 0.2.0 still names the janitor and says the install is unconditional
column: complete
status: archived
created: 2026-11-18T10:33:54+0100
updated: 2026-11-20T01:09:45+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:54+0100
implementation-commits: [2a2c6ec]
---

# The changelog of 0.2.0 still names the janitor and says the install is unconditional

## Issue

Met on 2026-11-18 (commit 3a7bfe4, TRDD-QOTJU5XU). Two points in the 0.2.0 section of `CHANGELOG.md`: by a worker's report one line (line 26 at that commit) still names the janitor; and the entry on the SessionStart install now says "unconditionally", although the installer installs nothing when `CLAUDE_PLUGIN_DATA` is not set and no rule when a reference fails (read in `scripts/install-rules.mjs` by the main session).

## Task

Reword both lines.

## Acceptance

- [x] The 0.2.0 section names neither the janitor nor ai-maestro, and its install entry states the two conditions.

## Approval log

- 2026-11-18T10:33:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T00:40:47+0100 — column → design by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:47+0100 — column → todo by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:48+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:48+0100 — column → plan by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:49+0100 — column → dispatch by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T00:40:49+0100 — column → dev by main-agent@3-pillars-tasks-management. docs worker docs-qy-26 on main, files CHANGELOG.md and rules/references/trdd-design-tasks-full.md only.
- 2026-11-20T01:09:45+0100 — COMPLETE by main-agent@3-pillars-tasks-management. acceptance met in 2a2c6ec, checked by the main session against both scripts.

## Notes

2026-11-20 CORRECTION (main session): the moves through verify_assumptions and plan on 2026-11-20 recorded no assumption check and no plan file; they were bookkeeping before dispatch. Nothing was re-checked: the worker reads scripts/install-rules.mjs whole and quotes each changed line; its report is the first check.

## Result (2026-11-20)

Commit 2a2c6ec. The install entry states both conditions: nothing is written when CLAUDE_PLUGIN_DATA is unset or blank (install-rules.mjs, the trimmed dataRaw check), and no rule is installed when a reference fails (the refFailed gate; shims are written first). The uninstall clause was checked against scripts/uninstall-rules.mjs (marker-only removal, KEPT plus exit 1 on a failed removal). The archive entry no longer names the product or its home folder; AID_AUTH stays as the variable the refusal reads. grep -i 'maestro|janitor' over CHANGELOG.md finds nothing. rules-text 10/0 run alone.
