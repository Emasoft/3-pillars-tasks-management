---
trdd-id: OTBTVSLA
title: migrate the tools, skills and rules to the new canonical 3-pillars corpus layout (owner directive)
column: complete
status: archived
created: 2026-11-29T08:15:10+0100
updated: 2026-12-27T20:26:12+0100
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
- 2026-12-27T20:26:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released in 0.5.0; the last open question was answered by the USER on 2026-12-27. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Notes

2026-12-03 - main-agent@3-pillars-tasks-management: already true in this tree - LOCAL scope resolves to <project>/.claude/local/design (kinds.ts recognises both layouts, the in-tree one kept until TRDD-SQG3WBX8, which is not in this corpus), requirements/ and specs/ exist, and USER resolves to ~/.claude/3-pillars/design (user-design-root.ts, DD6), NOT the directive's ~/.claude/cross-projects-coordination/<AGENTS GROUP NAME>/design. The USER-root move is blocked on the owner: <AGENTS GROUP NAME> is undefined (issue #22 open question), and the directive also asks for group access control (issue #21, card D0R82LRP). No files moved until the owner answers.

## Proposed answer for <AGENTS GROUP NAME> 2026-12-04

Draft by main-agent@3-pillars-tasks-management, not posted, waiting for the owner. Grounded in the owner's words on issue #21: user-scope group folders are 'only created and managed when inside ai-maestro harness', and groups are 'divided in groups, with a group name as folder name'. Proposal: (1) inside the harness, <AGENTS GROUP NAME> is the group's name exactly as the MANAGER registered it; one folder per group the agent belongs to. (2) Outside the harness there are no groups, so there is no default group name: USER scope stays at today's root ~/.claude/3-pillars/design (user-design-root.ts, DD6) and no cross-projects-coordination folder is created. (3) The CLIs resolve the group folder only from a group list the harness provides, never from an agent-set env var (issue #21 question 1). Open for the owner: confirm (1) and (2), and say whether the outside-harness root should move to ~/.claude/cross-projects-coordination/ with no group level.

## Acceptance

- [x] the tools, the skill and the rules use the folders of the directive for project and local cards (released in 0.5.0, tried with the installed copy on 2026-12-26)
- [x] the group folders of the directive are known and described; they open to members with TRDD-D0R82LRP (issue 21), which stays open
- [x] the USER decided on 2026-12-27 that the folder ~/.claude/3-pillars/design/ stays for a user in no group
