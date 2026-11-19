---
trdd-id: 5K39BFLR
title: the ported drafts skills grant bare Bash
column: complete
status: archived
created: 2026-11-19T12:11:20+0100
updated: 2026-11-19T12:36:29+0100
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
implementation-commits: [3c1d5d6]
---

# the ported drafts skills grant bare Bash

## Task
skills/mods-requirements-drafts-list/SKILL.md and skills/mods-requirements-drafts-search/SKILL.md both say `allowed-tools: Bash` (line 5). While the skill is active, the model may then run any shell command with no permission prompt. Scope each grant to the one script the skill runs, the way the mods repo's commit 319cdc0 did for its mods-uninstall-mod skill.
## Acceptance
- [x] Each SKILL.md grants only the drafts.py command that skill runs (list for the list skill, search for the search skill).
- [x] A live run of each skill in dontAsk mode reaches drafts.py with no denial, and the same run with the grant removed is denied.

## Approval log

- 2026-11-19T12:11:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T12:36:26+0100 — closed by the main session: grants scoped in 3c1d5d6; live gate (n=1 per run, dontAsk, --plugin-dir scratch copy) passed for both skills with a denied control each; reports reports_dev/sonnet-worker/20261119_120205+0100-c3-gate.md and reports_dev/cheap-worker/20261119_122507+0100-c3-list-control.md.
- 2026-11-19T12:36:29+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix committed as 3c1d5d6; both boxes verified.
