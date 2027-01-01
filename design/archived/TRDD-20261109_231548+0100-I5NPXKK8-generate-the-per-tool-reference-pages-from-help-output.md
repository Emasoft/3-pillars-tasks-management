---
trdd-id: I5NPXKK8
title: Generate the per-tool reference pages from help output
column: cancelled
status: archived
created: 2026-11-09T23:15:48+0100
updated: 2026-12-26T17:01:08+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:48+0100
labels: [3pillars-tools]
---

# Generate the per-tool reference pages from help output

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K142.
Template: T-DOCS (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [ ] skills/3pillars-tools/references/{trddgrep,prrdgrep,specgrep,kanbangrep}.md are produced by a script from each tool's help; a test fails on drift

## Notes

2026-12-26, not built: the pages would be a second copy of what each tool prints with the verb help (185, 151, 67 and 24 lines), about 37 KB. The skill names that verb. The help always belongs to the copy that runs, and a page would not when an older copy comes first on PATH, which is the very trap the skill warns of. The probe of TRDD-W2NFHTI3 needed no such page.

## Approval log

- 2026-11-09T23:15:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T17:01:08+0100 — CANCELLED by main-agent@3-pillars-tasks-management. the help of each tool is that page, and it is always the one of the copy that runs.
