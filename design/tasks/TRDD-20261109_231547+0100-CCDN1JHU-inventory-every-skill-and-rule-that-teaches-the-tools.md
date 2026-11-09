---
trdd-id: CCDN1JHU
title: Inventory every skill and rule that teaches the tools
column: todo
status: tasked
created: 2026-11-09T23:15:47+0100
updated: 2026-11-09T23:16:58+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:47+0100
labels: [3pillars-tools]
---

# Inventory every skill and rule that teaches the tools

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K140.
Template: T-DOCS (plan rev 3, section 8)
## Done when
- [ ] a report lists every file that names a trddgrep, prrdgrep, specgrep or kanbangrep command, with each command run against a fixture corpus and its exit status recorded
## Steps
- (1) Start from the inventory report of 2026-11-05 (the Explore agent's output, which P05 copies into reports_dev/3pillars-tools/). List the files: the plugin's rules/, ~/.claude/rules, and the skills of every installed plugin.
  Gate: the file list is in the report.
- (2) Extract each command and run it with a fake HOME against a fixture corpus.
  Gate: every command has an exit status, and each stale one has a file:line.
- (3) Route the stale lines to their owners. The janitor's lines go to the janitor session by SendMessage. Lines in ai-maestro files go to the owner, because an issue there is outward-facing.
  Gate: the message is sent; the owner list is in the report.

## Approval log

- 2026-11-09T23:15:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
