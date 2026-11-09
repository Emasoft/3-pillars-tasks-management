---
trdd-id: KNXQ5OYR
title: Propose edits to the two user rules
column: todo
status: tasked
created: 2026-11-09T23:15:50+0100
updated: 2026-11-09T23:17:00+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:50+0100
labels: [3pillars-tools]
---

# Propose edits to the two user rules

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K148.
Template: T-DOCS (plan rev 3, section 8)
Order (plan section 10): after K143.
## Done when
- [ ] design/proposals holds the exact diff for ~/.claude/rules/governance-trdd-kanban.md and trdd-read-whole-card.md; the owner approves it before any edit
## Steps
- The diff: add kanbangrep to the tool table; drop "No `kanban` CLI"; replace the tldr recipe with `trddgrep cat`; drop `yarn trdd:fix`.
- (1) Write the proposal.
  Gate: the owner's approval is quoted on the card.
- (2) Copy both files into docs_dev/user-rules-backup/<ts>/. ~/.claude/rules is not in git, so this copy is the RULE 0 restore point.
  Gate: cmp passes on both copies.
- (3) A worker applies the diff with fastedit.
  Gate: `diff` against the backup equals the approved diff.

## Approval log

- 2026-11-09T23:15:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
