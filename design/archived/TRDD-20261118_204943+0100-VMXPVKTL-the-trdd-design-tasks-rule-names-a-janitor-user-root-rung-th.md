---
trdd-id: VMXPVKTL
title: the trdd-design-tasks rule names a janitor USER root rung that the code no longer has
column: complete
status: archived
created: 2026-11-18T20:49:43+0100
updated: 2026-11-18T20:55:45+0100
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
approval-datetime: 2026-11-18T20:49:43+0100
---

# the trdd-design-tasks rule names a janitor USER root rung that the code no longer has

## Issue
Audit row I7, checked by the main session 2026-11-18: `rules/trdd-design-tasks.md` line 35 and `rules/references/trdd-design-tasks-full.md` line 1004 describe a rung (b), the janitor data folder `design/`, in the USER root resolution; `src/lib/pillar/user-design-root.ts` lines 5-6 resolve only `PILLARS_USER_DESIGN_DIR` and then `~/.claude/3-pillars/design`. The rule contradicts the shipped code and names another product path. Line 673 of the reference also lists that folder in a find command.
## Task
Remove rung (b) and the janitor folder from both rule texts, keeping the true resolution order.
## Acceptance
- [x] Both rule texts give the resolution order of `user-design-root.ts` and name no janitor folder.

## Approval log

- 2026-11-18T20:49:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T20:55:45+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the two rule texts match user-design-root.ts and name no janitor folder; checked by diff, grep and the rule-text test.

## Result (2026-11-18)

Worker report `reports_dev/sonnet-worker/20261118_205402+0100-VMXPVKTL-rule-rung.md`; diff read whole by the main session. `rules/trdd-design-tasks.md` (the `user` row) and `rules/references/trdd-design-tasks-full.md` (the resolution paragraph and the `find` command near line 673) now give (a) `PILLARS_USER_DESIGN_DIR`, (b) `~/.claude/3-pillars/design/`; a grep of both for `ai-maestro-janitor-ai-maestro-plugins` prints nothing (exit 1). `tests/rules-text.test.mjs` run alone: 8 of 8 pass. `tests/index-location-gaps.test.mjs` near line 606 asserts code behaviour (the janitor folder is an ordinary PROJECT corpus), not the rule text. Left: `tests/prrd-init.test.mjs` 479 and `tests/registry.test.mjs` 219-220 still call the default root rung (c) and the janitor rung (b), in comments or titles; that belongs to TRDD-FGWU5EUR, which already holds a test title with the old rung wording.
