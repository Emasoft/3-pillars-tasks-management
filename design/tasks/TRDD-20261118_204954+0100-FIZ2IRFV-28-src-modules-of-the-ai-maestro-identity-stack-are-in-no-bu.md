---
trdd-id: FIZ2IRFV
title: 28 src modules of the ai-maestro identity stack are in no bundle
column: todo
status: tasked
created: 2026-11-18T20:49:54+0100
updated: 2026-11-18T20:49:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T20:49:54+0100
---

# 28 src modules of the ai-maestro identity stack are in no bundle

## Issue
By the audit (DEAD section), 28 files under `src/lib` and `src/types` (agent-registry, governance, signed-ledger, session-auth, host-keys, argon2 and others) are in none of the four bundles and are imported only by each other; `tests/bundle-no-aimaestro-stack.test.mjs` asserts they stay absent from the bundles. `argon2` is a devDependency only. Not checked: references by a dynamic string.
## Task
Remove the 28 files and the devDependency they alone need, keep or rewrite the absence test so it still guards the bundles, and run typecheck and lint. This comes before the code change of the registry card, per the rule that dead code goes first in its own commit.
## Acceptance
- [ ] The 28 files are gone, typecheck and lint are clean, the bundles build byte-identical, and the absence test passes run alone.

## Approval log

- 2026-11-18T20:49:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
