---
trdd-id: B96KOJGE
title: GitHub issue 63 no verb redacts an absolute path in an archived card
column: todo
status: tasked
created: 2026-12-18T01:08:12+0100
updated: 2026-12-18T08:14:26+0100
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
approval-datetime: 2026-12-18T01:08:12+0100
---

# GitHub issue 63 no verb redacts an absolute path in an archived card

Issue 63, opened 2026-12-16 from the llm-externalizer project. A release gate (CPV strict) reports machine-bound absolute paths quoted in cards under design/archived/. trddgrep refuses body edits on terminal cards, and card writes go only through trddgrep, so the finding cannot be fixed. Requested: a narrow verb or flag for terminal cards that rewrites only an absolute path to a repo-relative or placeholder form, leaves every other byte unchanged, does not bump updated:, and logs the change in the approval log. Related: TRDD-S9CRV1XS (no verb can amend an archived card). Open design point: whether archived cards reuse the redaction rules of sanitize-reports. Frozen-card rule 12 already allows a machine-verifiably false line to be removed, so a path redaction would be a narrow, auditable exception.

## Approval log

- 2026-12-18T01:08:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T08:14:26+0100 — column → todo. open issue 63 reports a blocked release in another project.
