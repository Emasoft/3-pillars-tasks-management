---
trdd-id: 5K39BFLR
title: the ported drafts skills grant bare Bash
column: dev
status: tasked
created: 2026-11-19T12:11:20+0100
updated: 2026-11-19T12:11:20+0100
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
approval-datetime: 2026-11-19T12:11:20+0100
parent-trdd: N1WOZXB3
---

# the ported drafts skills grant bare Bash

## Task
skills/mods-requirements-drafts-list/SKILL.md and skills/mods-requirements-drafts-search/SKILL.md both say `allowed-tools: Bash` (line 5). While the skill is active, the model may then run any shell command with no permission prompt. Scope each grant to the one script the skill runs, the way the mods repo's commit 319cdc0 did for its mods-uninstall-mod skill.
## Acceptance
- [ ] Each SKILL.md grants only the drafts.py command that skill runs (list for the list skill, search for the search skill).
- [ ] A live run of each skill in dontAsk mode reaches drafts.py with no denial, and the same run with the grant removed is denied.

## Approval log

- 2026-11-19T12:11:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
