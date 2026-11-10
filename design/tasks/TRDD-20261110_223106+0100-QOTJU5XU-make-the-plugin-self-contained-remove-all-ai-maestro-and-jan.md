---
trdd-id: QOTJU5XU
title: make the plugin self-contained - remove all ai-maestro and janitor coupling
column: todo
status: tasked
created: 2026-11-10T22:31:06+0100
updated: 2026-11-10T22:41:38+0100
current-owner: user
created-by: user
task-type: refactor
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-10T22:31:06+0100
---

# make the plugin self-contained - remove all ai-maestro and janitor coupling

## Approval log

- 2026-11-10T22:31:06+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-10T22:41:38+0100 — column → todo. owner directive, phase 2 of the self-contained rework; phase 1 (README) in flight

## Done when

The plugin has zero references to ai-maestro or the janitor in its source, scripts, hooks, README, CHANGELOG, and NOTICE. The installer installs rules unconditionally (no janitor gate, no presence test, no installed_plugins.json check). The user-scope design root is ~/.claude/3-pillars/design/ with no janitor fallback. The SessionStart hook has no ai-maestro harness detection. The plugin works as a drop-in task manager in any Claude Code install with no knowledge of other plugins.
- [ ] 36 src/scripts/hooks files: remove or genericize ai-maestro/janitor references
- [ ] scripts/install-rules.mjs: remove janitor coexistence gate, presence test, installed_plugins.json check — install rules unconditionally
- [ ] src/lib/pillar/user-design-root.ts: remove janitor data-directory fallback
- [ ] SessionStart hook: remove ai-maestro harness detection (AIMAESTRO_AGENT etc.)
- [ ] README, CHANGELOG, NOTICE: zero ai-maestro/janitor mentions
- [ ] kanban viewer (read-only board render) — separate card, referenced here
- [ ] all tests pass, typecheck clean after the sweep

## Owner directive

2026-11-10, three messages: (1) the plugin is independent from ai-maestro, README must not refer to ai-maestro at all. (2) the janitor is also a separate independent plugin, README must not refer to the janitor plugin at all. (3) the plugin must work as a self-contained, self-sufficient task management system — a drop-in task manager for any Claude install (local or user scope) that handles task management from requirements to TRDDs, plus a kanban viewer (not editor for now).
