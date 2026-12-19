---
trdd-id: 18WEQYQ4
title: fix writes titles without the title check and edit is unchecked for it
column: backburner
status: tasked
created: 2026-12-19T04:04:56+0100
updated: 2026-12-19T04:39:53+0100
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
approval-datetime: 2026-12-19T04:04:56+0100
---

# fix writes titles without the title check and edit is unchecked for it

Follow-up of TRDD-Z3M0IOWY. fixCorpus writes title lines from the heading in trdd-doctor.ts without the titleSurvivesHeader check, and the edit verb was not checked. Read from the code, not reproduced.

## Notes

- 2026-12-19 main agent: fix reproduced writing title 123 from a heading, it now quotes such a title at both places. 145 of 145 in title-scalar, write-verbs-parse-error and biark-header-routes. The edit verb is still unchecked.

## Approval log

- 2026-12-19T04:04:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
