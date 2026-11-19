---
trdd-id: 9T9I8K65
title: prrdgrep show refuses a rule number given without its version
column: superseded
status: archived
created: 2026-11-19T14:01:29+0100
updated: 2026-11-19T19:06:58+0100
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
approval-datetime: 2026-11-19T14:01:29+0100
superseded-by: [YDII4J54]
---

# prrdgrep show refuses a rule number given without its version

## Issue
Found on 2026-11-19 with this repo build dist/prrdgrep.mjs. prrdgrep show G58.1, show 58.1 and show S58.1 each print rule G58.1, but show G58 and show 58 exit with: no PRRD record "G58" (or "58"). rules/references/prrd-design-rules-full.md line 130 says tools that look up rules MUST accept the number alone, giving both 70.3 and 70 as examples, and rules/prrd-design-rules.md line 95 defines a citation with no version, such as PRRD G64, as whatever rule 64 says now. So such a citation cannot be looked up with the tool.

## Task
Make show, and every other verb that takes a rule id, resolve a number with no version to the current version of that rule, ignoring the letter as it does today.

## Acceptance
- [ ] show G58, show 58 and show S58 print the current version of rule 58.
- [ ] A number with no version that names no rule still exits with the not-found message.
- [ ] Every other verb that takes a rule id accepts the same form, or this card lists the verbs that do not and why.
- [ ] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T14:01:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:06:58+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. duplicate of TRDD-YDII4J54, which now carries its acceptance.
