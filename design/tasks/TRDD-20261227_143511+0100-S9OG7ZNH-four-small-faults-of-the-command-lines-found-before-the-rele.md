---
trdd-id: S9OG7ZNH
title: four small faults of the command lines found before the release after 0.5.0
column: backburner
status: tasked
created: 2026-12-27T14:35:11+0100
updated: 2026-12-27T14:35:11+0100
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

- [ ] prrdgrep validate <TRDD> refuses every option but --json and --design-dir, held by a test
- [ ] a try: line never offers an option that the verb refuses, in all three tools, held by a test
- [ ] --key-phrase refuses --design-body and --no-design-body, held by a test
- [ ] prrdgrep and specgrep print the help beside any known option, as trddgrep does, held by a test

## Approval log

- 2026-12-27T14:35:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
