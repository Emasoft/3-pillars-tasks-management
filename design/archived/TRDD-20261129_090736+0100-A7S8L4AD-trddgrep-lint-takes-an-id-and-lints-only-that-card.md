---
trdd-id: A7S8L4AD
title: trddgrep lint takes an id and lints only that card
column: complete
status: archived
created: 2026-11-29T09:07:36+0100
updated: 2026-11-29T09:28:08+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T09:07:36+0100
implementation-commits: [4ae3656]
---

# trddgrep lint takes an id and lints only that card

## Issue
Emasoft/3-pillars-tasks-management#30. The CPV session's worker flow edits one card, then needs to lint that card alone and read the exit status. Today (0.2.4) `trddgrep lint <id>` is refused with exit 2 ("unrecognised argument(s) on `lint`").

## Task
Accept an optional card id on `lint`: lint only that card, same output format, exit codes as today: 0 clean, 1 findings, 2 no-run (an unknown id is a no-run).

## Acceptance
- [x] `trddgrep lint <id>` prints only that card's findings; exit 0 when it has none, 1 when it has some.
- [x] `trddgrep lint <unknown-id>` exits 2 with a message that names the id.
- [x] `trddgrep lint` with no id behaves as before.
- [x] `trddgrep help` documents the id form.
- [x] One test file covers the three cases above.

## Approval log

- 2026-11-29T09:07:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:07:39+0100 — column → todo by main-agent@3-pillars-tasks-management. mandated by issue #30; standalone project, main agent approves.
- 2026-11-29T09:19:22+0100 — column → dev by main-agent@3-pillars-tasks-management. pulled from todo; implementation started.
- 2026-11-29T09:28:08+0100 — COMPLETE by main-agent@3-pillars-tasks-management. all five acceptance boxes proven; built in 4ae3656.

## Notes

2026-11-29 main agent: built in 4ae3656. tests/lint-card-id.test.mjs (9 tests) passed when run alone; bundles rebuilt twice, byte-identical; check:bundles, typecheck, eslint and ubs exit 0. Known limit: a cross-card finding is matched to the id by a whole-id match on its message, because Finding has no structured field for the second card. Issue #30 closes when this ships in a release.
