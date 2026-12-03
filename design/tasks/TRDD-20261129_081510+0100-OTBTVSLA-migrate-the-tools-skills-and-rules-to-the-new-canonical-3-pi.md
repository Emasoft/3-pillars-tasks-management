---
trdd-id: OTBTVSLA
title: migrate the tools, skills and rules to the new canonical 3-pillars corpus layout (owner directive)
column: backburner
status: tasked
created: 2026-11-29T08:15:10+0100
updated: 2026-12-03T11:56:30+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T08:15:10+0100
---

# migrate the tools, skills and rules to the new canonical 3-pillars corpus layout (owner directive)

From GitHub issue #22 (https://github.com/Emasoft/3-pillars-tasks-management/issues/22); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-12-03 - main-agent@3-pillars-tasks-management: already true in this tree - LOCAL scope resolves to <project>/.claude/local/design (kinds.ts recognises both layouts, the in-tree one kept until TRDD-SQG3WBX8, which is not in this corpus), requirements/ and specs/ exist, and USER resolves to ~/.claude/3-pillars/design (user-design-root.ts, DD6), NOT the directive's ~/.claude/cross-projects-coordination/<AGENTS GROUP NAME>/design. The USER-root move is blocked on the owner: <AGENTS GROUP NAME> is undefined (issue #22 open question), and the directive also asks for group access control (issue #21, card D0R82LRP). No files moved until the owner answers.
