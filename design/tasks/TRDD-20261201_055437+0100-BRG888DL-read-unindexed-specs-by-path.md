---
trdd-id: BRG888DL
title: Read unindexed specs by path
column: backburner
status: tasked
created: 2026-12-01T05:54:37+0100
updated: 2026-12-01T05:54:37+0100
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
approval-datetime: 2026-12-01T05:54:37+0100
---

# Read unindexed specs by path

## Task

GitHub issue #43: https://github.com/Emasoft/3-pillars-tasks-management/issues/43

Add a read-only specgrep show --path form for an eligible Markdown document in the selected spec corpus. The edit --path verb needs an original source line and its exact text. Unindexed documents have no record to show. This card does not change path edits (TRDD-1GHIKENX and TRDD-YBWC5FRV).

## Acceptance

- [ ] An unindexed regular spec shows numbered original source lines, including blank lines and frontmatter when present. Cover CRLF and an unterminated final line.
- [ ] The command reads only the selected admissible document. Refuse out-of-corpus and unsafe targets and ambiguous selector combinations, without writing or printing the refused file.
- [ ] Record-ID show and edit --path keep their existing behavior. Help names the new form. Focused tests cover these controls.

## Approval log

- 2026-12-01T05:54:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
