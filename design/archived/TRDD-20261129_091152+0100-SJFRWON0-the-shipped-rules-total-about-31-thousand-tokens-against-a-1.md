---
trdd-id: SJFRWON0
title: the shipped rules total about 31 thousand tokens against a 10 thousand token budget
column: complete
status: archived
created: 2026-11-29T09:11:52+0100
updated: 2026-11-29T10:25:59+0100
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
approval-datetime: 2026-11-29T09:11:52+0100
---

# the shipped rules total about 31 thousand tokens against a 10 thousand token budget

## Issue
CPV --strict on 2026-11-29 at 35a4285 warns: total rules content is about 31,258 estimated tokens (125,032 chars), over the 10,000 token budget. Inferred, not measured: the setup mod installs these rules into the user rules folder, where Claude Code loads them into every session; acceptance box 1 checks this with the per-file sizes.
2026-11-29, measured at 655d22e: the setup mod installs only the top-level rules/*.md into the user rules folder (setup.config.json rules.groups; hooks/plugin-setup/logic.ts:825 keeps the .md names of one directory listing). Those three files are universal-kanban.md 5,705, prrd-design-rules.md 10,486 and trdd-design-tasks.md 13,566 chars: 29,757 chars, about 7.4k tokens, within the 10k budget. rules/references/ (96,432 chars) goes to the plugin data folder and is read only on demand; CPV counts it because validate_rules.py:426 collects rules_dir.rglob("*.md"). The inference above, that the 31k tokens load in every session, was wrong.
Decision 2026-11-29: keep the size; no split and no move. The warning is a CPV over-count, filed as Emasoft/claude-plugins-validation#309.

## Acceptance
- [x] Decide, with the measured size per rule file, whether to split rules into path-specific rules, move detail into references, or keep the size, and write the decision and its reason here.
- [x] Apply the decision, or record why the size stays.

## Approval log

- 2026-11-29T09:11:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:11:58+0100 — column → todo by main-agent@3-pillars-tasks-management. found by CPV --strict at 35a4285; standalone project, main agent approves.
- 2026-11-29T10:25:59+0100 — COMPLETE by main-agent@3-pillars-tasks-management. decision recorded: the loaded rules are about 7.4k tokens; the warning is CPV#309.
