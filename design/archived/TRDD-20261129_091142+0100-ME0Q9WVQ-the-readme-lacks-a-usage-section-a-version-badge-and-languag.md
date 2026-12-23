---
trdd-id: ME0Q9WVQ
title: the README lacks a usage section, a version badge and language tags on two code blocks
column: complete
status: archived
created: 2026-11-29T09:11:42+0100
updated: 2026-11-29T10:09:02+0100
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
approval-datetime: 2026-11-29T09:11:42+0100
implementation-commits: [e04b84c, e6b4c72]
---

# the README lacks a usage section, a version badge and language tags on two code blocks

## Issue
CPV --strict on 2026-11-29 at 35a4285 warns four times on README.md: no usage section (## Usage, ## Examples or ## How to Use); the code blocks at lines 13 and 29 have no language tag; no version-X.Y.Z-blue shields.io badge, so the badge step of publish.py has nothing to rewrite on release.

## Acceptance
- [x] README.md has a usage section.
- [x] README.md has a version badge that shows the current version.
- [x] Both code blocks carry a language tag.
- [x] A new CPV --strict run reports none of the four warnings.

## Approval log

- 2026-11-29T09:11:42+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:11:56+0100 — column → todo by main-agent@3-pillars-tasks-management. found by CPV --strict at 35a4285; standalone project, main agent approves.
- 2026-11-29T10:03:19+0100 — column → dev by main-agent@3-pillars-tasks-management. pulled from todo.
- 2026-11-29T10:09:02+0100 — COMPLETE by main-agent@3-pillars-tasks-management. four README warnings gone in CPV --strict after e6b4c72.

## Notes

2026-11-29 main agent: e04b84c fixed the four README warnings but caused two (no badge markers; renaming Quick start removed the heading the installation check accepted). e6b4c72 added the BADGES-START/END markers and renamed Install to Installation. CPV --strict after e6b4c72: CRITICAL, MAJOR, MINOR, NIT 0, WARNING 13, none on README.md. Not checked here: the 22 markdownlint findings on README.md that a worker called pre-existing (it ran with no repo config); the publish gate is the real check.
