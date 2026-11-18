---
trdd-id: B3Y50GQ6
title: devDependencies left without an importer after the dead ai-maestro modules were removed
column: todo
status: tasked
created: 2026-11-18T21:02:55+0100
updated: 2026-11-18T21:02:55+0100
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
approval-datetime: 2026-11-18T21:02:55+0100
---

# devDependencies left without an importer after the dead ai-maestro modules were removed

## Issue
TRDD-FIZ2IRFV removed 28 dead src modules (2026-11-18). By its worker (report `reports_dev/sonnet-worker/20261118_205524+0100-FIZ2IRFV-dead-modules.md`), a grep of code files for `argon2`, `bcryptjs`, `fast-json-patch` and the `uuid` package now finds only comments and the FORBIDDEN lists in `src/lib/trdd-archivable-states.ts` line 4 and `tests/bundle-no-aimaestro-stack.test.mjs` lines 33-38; a name built at run time was not ruled out. All four are devDependencies in `package.json`. `scripts/ensure-deps.sh` runs `npm ci --omit=dev`, which fails when `package.json` and the lock disagree, so the lock must change in the same commit.
## Task
Confirm each of the four has no importer, remove the unused ones from `package.json` and regenerate `package-lock.json`, then run `npm ci --omit=dev` on a copy of the tree and the build.
## Acceptance
- [ ] The unused devDependencies are gone, the lock matches, `npm ci --omit=dev` succeeds on a copy, and the build output is unchanged.

## Approval log

- 2026-11-18T21:02:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
