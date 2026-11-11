---
trdd-id: F191UWCD
title: remove janitor fallback from user-design-root.ts
column: complete
status: archived
created: 2026-11-11T00:36:35+0100
updated: 2026-11-11T03:37:35+0100
current-owner: user
created-by: user
task-type: refactor
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-11T00:36:35+0100
parent-trdd: QOTJU5XU
blocked-by: []
pre-block-column: 
---

# remove janitor fallback from user-design-root.ts

## Approval log

- 2026-11-11T00:36:35+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-11T00:40:41+0100 — column → blocked. migration must land first
- 2026-11-11T01:10:28+0100 — column → todo by user. blocker CQB20SZ8 complete: 17 USER-scope items migrated to ~/.claude/3-pillars/design/ Cleared blocked-by (all blockers terminal).
- 2026-11-11T03:37:35+0100 — COMPLETE by user. rung (b) removed (commit 29a7301), migration CQB20SZ8 complete, typecheck clean, zero janitor refs.

## Done when

- [x] src/lib/pillar/user-design-root.ts: remove rung (b) — the janitor data-directory fallback. Keep (a) PILLARS_USER_DESIGN_DIR override and (c) default ~/.claude/3-pillars/design/. Remove unused fs import.
- [x] BLOCKER: migrate 17 USER-scope cards from janitor design path to ~/.claude/3-pillars/design/ BEFORE this code change is committed
- [x] typecheck clean, grep for janitor/ai-maestro returns zero

## Worker report

Code change done: rung (b) removed, fs import gone, docblock renumbered, zero janitor/ai-maestro matches. Typecheck clean (27 baseline errors, none in this file). NOT committed — migration blocks it. Stale janitor refs remain in: src/lib/pillar/kinds.ts:428,459-460, src/lib/pillar/prrd-init.ts:238, dist/*.mjs (rebuilt from src), 4 test files. Report: reports_dev/user-design-root/20261111_003658+0100-janitor-fallback-removed.md
