---
trdd-id: OP7BRSR5
title: trddgrep new --authority help says W like --author, and its error lists no accepted values
column: complete
status: archived
created: 2026-11-29T08:15:11+0100
updated: 2026-12-03T07:38:06+0100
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
approval-datetime: 2026-11-29T08:15:11+0100
implementation-commits: [80f9183]
---

# trddgrep new --authority help says W like --author, and its error lists no accepted values

From GitHub issue #26 (https://github.com/Emasoft/3-pillars-tasks-management/issues/26); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T07:38:06+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Verification

2026-12-03: fixed in 80f9183. `bin/trddgrep.mjs new --help` prints `[--min-approval ROLE] [--authority ROLE]`; a probe with `--authority main-agent@design` exits 2 listing none, orchestrator, chief-of-staff, manager, user, maestro. Typecheck clean, bundles rebuilt and in parity, tests/authority-help.test.mjs passes.

## Acceptance

- [x] The `new` usage line says `--min-approval ROLE` and `--authority ROLE`, never `W`.
- [x] The help block lists every role of AUTHORITY_RANK, kept in lockstep by tests/authority-help.test.mjs.
- [x] The error message lists the accepted roles (already present in src/lib/trdd-create.ts).
