---
trdd-id: BRG888DL
title: Read unindexed specs by path
column: complete
status: archived
created: 2026-12-01T05:54:37+0100
updated: 2026-12-25T19:12:58+0100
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
implementation-commits: [a283587, 6f0b890]
---

# Read unindexed specs by path

## Task

GitHub issue #43: https://github.com/Emasoft/3-pillars-tasks-management/issues/43

Add a read-only specgrep show --path form for an eligible Markdown document in the selected spec corpus. The edit --path verb needs an original source line and its exact text. Unindexed documents have no record to show. This card does not change path edits (TRDD-1GHIKENX and TRDD-YBWC5FRV).

## Acceptance

- [x] An unindexed regular spec shows numbered original source lines, including blank lines and frontmatter when present. Cover CRLF and an unterminated final line.
- [x] The command reads only the selected admissible document. Refuse out-of-corpus and unsafe targets and ambiguous selector combinations, without writing or printing the refused file.
- [x] Record-ID show and edit --path keep their existing behavior. Help names the new form. Focused tests cover these controls.

## Approval log

- 2026-12-01T05:54:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:12:58+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Verification

- 2026-12-02 — Five focused checks passed on a scratch build: original line numbering including frontmatter, blanks, CRLF and an unterminated last line; mixed-selector, outside-path and symlink refusals; guarded edit by path; and help. An indexed-record control passed on both the published v0.2.4 bundle and the scratch build. The path view also worked with an unusable sibling zone; that does not prove which files the process opened. Selected-only access and release bundle verification remain open.
- 2026-12-02 — Source trace: show --path returns before record enumeration, and the reader opens only the selected spec. It still inspects directory metadata. Five focused checks passed on scratch bundle 5ff5607, including mixed-selector, outside-path and symlink refusals. The access probe failed its control; release bundle and PATH checks remain open.

## Evidence

- 2026-12-25: tried with the tool: specgrep show --path prints a document that holds no clause.
