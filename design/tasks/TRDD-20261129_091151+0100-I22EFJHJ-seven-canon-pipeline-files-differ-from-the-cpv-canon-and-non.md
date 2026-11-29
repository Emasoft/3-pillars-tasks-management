---
trdd-id: I22EFJHJ
title: seven canon pipeline files differ from the CPV canon and none is declared an intentional divergence
column: todo
status: tasked
created: 2026-11-29T09:11:51+0100
updated: 2026-11-29T09:14:16+0100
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
approval-datetime: 2026-11-29T09:11:51+0100
---

# seven canon pipeline files differ from the CPV canon and none is declared an intentional divergence

## Issue
CPV --strict on 2026-11-29 at 35a4285 reports RC-PIPELINE-DRIFT-001 for scripts/publish.py, git-hooks/pre-push, .github/workflows/ci.yml, .github/workflows/release.yml, .github/workflows/notify-marketplace.yml, .mega-linter.yml and .ruff.toml. Some are deliberate (.ruff.toml carries a DELIBERATE DRIFT comment; publish.py is adapted to a Node plugin, TRDD-P3A58658). The warning names the way to keep a deliberate one: list it under cpv.pipeline.intentional_divergence in plugin.json.

## Acceptance
- [ ] Each of the seven files is classed deliberate or not, with the reason written here.
- [ ] Every deliberate file is listed under cpv.pipeline.intentional_divergence.
- [ ] Every other file is brought to the canon.
- [ ] A new CPV --strict run reports no RC-PIPELINE-DRIFT-001.
- [ ] scripts/cpv_network_resilience.py is mode 100644 with a shebang (CPV --strict warns on it); it is a canon file, so take the fix of Emasoft/claude-plugins-validation#307 at the next canon sync instead of a local chmod.

## Approval log

- 2026-11-29T09:11:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:11:57+0100 — column → todo by main-agent@3-pillars-tasks-management. found by CPV --strict at 35a4285; standalone project, main agent approves.
