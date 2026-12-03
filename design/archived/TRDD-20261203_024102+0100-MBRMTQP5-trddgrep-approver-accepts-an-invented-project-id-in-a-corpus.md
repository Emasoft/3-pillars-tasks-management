---
trdd-id: MBRMTQP5
title: trddgrep --approver accepts an invented project-id in a corpus with no PRRD project-id
column: complete
status: archived
created: 2026-12-03T02:41:02+0100
updated: 2026-12-03T07:24:20+0100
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
approval-datetime: 2026-12-03T02:41:02+0100
implementation-commits: [f842b5f]
---

# trddgrep --approver accepts an invented project-id in a corpus with no PRRD project-id

## Approval log

- 2026-12-03T02:41:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T02:41:14+0100 — column → todo. self-mandate: issue #42 triaged and ready
- 2026-12-03T07:24:20+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix committed, tests pass, issue closed.

## Done when

GitHub issue #42 (https://github.com/Emasoft/3-pillars-tasks-management/issues/42): in a corpus with no PRRD project-id, '--approver main-agent@report-sanitizer' was accepted and written to an archived card's approval log, though report-sanitizer is no project-id anywhere.
- [x] With no PRRD project-id, a 'main-agent@X' approver (or author/assignee) is refused unless X is the corpus folder name normalized as prrdgrep init would (normalizeProjectId), and the refusal names the accepted forms
- [x] The help text documents the accepted approver form for a corpus with no project-id; tests cover accept and refuse
