---
trdd-id: CL76WOGM
title: the prrd reference says a bare rule number does not resolve, but it does
column: complete
status: archived
created: 2026-11-29T13:09:31+0100
updated: 2026-11-29T13:11:19+0100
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
approval-datetime: 2026-11-29T13:09:31+0100
---

# the prrd reference says a bare rule number does not resolve, but it does

## Issue
Found 2026-11-29 by the comparison of the janitor's 3-pillars rules with this plugin's. rules/references/prrd-design-rules-full.md lines 289-290 say: a bare number (show 70) does not resolve, give number and version, and that this breaks the MUST in Promote and demote (TRDD-YDII4J54). Checked: prrdgrep show 60 prints G60.1, so a bare number of an existing rule resolves, and TRDD-YDII4J54 is complete.

## Acceptance
- [x] The two lines say that a bare number resolves to the current version of the rule, and no longer claim the MUST is broken.

## Approval log

- 2026-11-29T13:09:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T13:10:01+0100 — column → todo by main-agent@3-pillars-tasks-management. found by the janitor rules comparison; standalone project, main agent approves.
- 2026-11-29T13:11:19+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the reference now says a bare number resolves.
