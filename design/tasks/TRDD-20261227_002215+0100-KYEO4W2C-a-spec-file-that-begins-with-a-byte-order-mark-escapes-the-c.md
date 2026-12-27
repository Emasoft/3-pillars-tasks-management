---
trdd-id: KYEO4W2C
title: a spec file that begins with a byte order mark escapes the check of its status
column: testing
status: tasked
created: 2026-12-27T00:22:15+0100
updated: 2026-12-27T13:42:03+0100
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
approval-datetime: 2026-12-27T00:22:15+0100
---

# a spec file that begins with a byte order mark escapes the check of its status

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. specgrep lint reports status: dev in a plain file and says nothing for the same text behind a byte order mark, because frontmatterEnd of src/lib/pillar/edit-guard.ts does not strip it.

## Acceptance

- [x] both files are reported by lint, and an edit that writes such a status is refused in both, held by a test

## Approval log

- 2026-12-27T00:22:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T13:19:08+0100 — column → testing by main-agent@3-pillars-tasks-management. built in 99da066c; waits for the full suite of the release. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
