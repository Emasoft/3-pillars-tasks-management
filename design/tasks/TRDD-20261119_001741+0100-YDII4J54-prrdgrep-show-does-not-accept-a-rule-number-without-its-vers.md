---
trdd-id: YDII4J54
title: prrdgrep show does not accept a rule number without its version as the PRRD rule requires
column: todo
status: tasked
created: 2026-11-19T00:17:41+0100
updated: 2026-11-19T00:17:41+0100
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
approval-datetime: 2026-11-19T00:17:41+0100
---

# prrdgrep show does not accept a rule number without its version as the PRRD rule requires

## Issue
Measured on a scratch corpus made by `prrdgrep init` in the session scratchpad, 2026-11-19, main session: `show 1` exits 1 (no PRRD record "1"); `show S1.1` works. `rules/prrd-design-rules.md` line 68 and `rules/references/prrd-design-rules-full.md` near line 129 say tools MUST accept the number alone (`70`), ignoring the letter.
## Task
Resolve a bare number to the rule with that number (any version), or change the rule with the USER word; pin with a test.
## Acceptance
- [ ] `show <number>` finds the rule, or the rule no longer requires it.

## Approval log

- 2026-11-19T00:17:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
