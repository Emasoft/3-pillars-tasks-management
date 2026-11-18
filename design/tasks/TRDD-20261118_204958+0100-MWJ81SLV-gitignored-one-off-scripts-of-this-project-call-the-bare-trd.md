---
trdd-id: MWJ81SLV
title: gitignored one-off scripts of this project call the bare trddgrep and memgrep on PATH
column: backburner
status: tasked
created: 2026-11-18T20:49:58+0100
updated: 2026-11-18T20:54:54+0100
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
approval-datetime: 2026-11-18T20:49:58+0100
---

# gitignored one-off scripts of this project call the bare trddgrep and memgrep on PATH

## Issue
Audit dev-tooling section: five one-off scripts under `scripts_dev/` (fix-parent-probe, update-card, update2-card, update3-card, mint-derived-1 of N1WOZXB3) call a bare `trddgrep`, which resolves to the ai-maestro copy (TRDD-0NOVKVWW); three memory scripts (`memory-grep-atom.sh`, `memory-grep-note.sh`, `memory-write-20261118.sh`) call the janitor `memgrep`, the tool of the user memory system, outside this plugin. The two scripts in use (`cards-apply-spec.sh`, `mint-cards.sh`) already call `bin/trddgrep`.
## Task
Point the one-off scripts at `bin/trddgrep` or move them out of use; leave `memgrep` as the user memory tool, since project memory is not a part of this plugin.
## Acceptance
- [ ] No script under `scripts_dev/` calls a bare `trddgrep`.

## Approval log

- 2026-11-18T20:49:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
