---
trdd-id: S9OG7ZNH
title: four small faults of the command lines found before the release after 0.5.0
column: testing
status: tasked
created: 2026-12-27T14:35:11+0100
updated: 2026-12-27T20:39:28+0100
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
approval-datetime: 2026-12-27T14:35:11+0100
---

# four small faults of the command lines found before the release after 0.5.0

Found by the review of the release candidate on 2026-12-27.

## Acceptance

- [x] prrdgrep validate <TRDD> refuses every option but --json and --design-dir, held by a test
- [x] a try: line never offers an option that the verb refuses, in all three tools, held by a test
- [x] --key-phrase refuses --design-body and --no-design-body, held by a test
- [x] prrdgrep and specgrep print the help beside any known option, as trddgrep does, held by a test

## Approval log

- 2026-12-27T14:35:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:01:04+0100 — column → dev by main-agent@3-pillars-tasks-management. a fix found by the release review or issue 78, small enough to need no design round. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
- 2026-12-27T20:39:28+0100 — column → testing. built; the single test files pass, the full suites run on the release copy.
