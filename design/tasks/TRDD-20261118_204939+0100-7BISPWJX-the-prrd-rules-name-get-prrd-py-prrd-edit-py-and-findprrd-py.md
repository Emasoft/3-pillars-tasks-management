---
trdd-id: 7BISPWJX
title: the PRRD rules name get-prrd.py prrd-edit.py and findprrd.py which this plugin does not ship
column: todo
status: tasked
created: 2026-11-18T20:49:39+0100
updated: 2026-11-18T20:49:39+0100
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
approval-datetime: 2026-11-18T20:49:39+0100
---

# the PRRD rules name get-prrd.py prrd-edit.py and findprrd.py which this plugin does not ship

## Issue
Audit row I6. `rules/prrd-design-rules.md` (22-23, 107) and `rules/references/prrd-design-rules-full.md` (215, 246, 255-297 and more) say these scripts ship alongside the rule; `git ls-files` has none of them (checked by the main session 2026-11-18). They are scripts of other products. TRDD-26FJ28AN plans to rewrite them; read it first.
## Task
Rewrite the scripts sections to the `prrdgrep` verbs this plugin ships, or record on TRDD-26FJ28AN that the rule waits for the replacements.
## Acceptance
- [ ] No shipped rule names a script this plugin does not ship.

## Approval log

- 2026-11-18T20:49:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
