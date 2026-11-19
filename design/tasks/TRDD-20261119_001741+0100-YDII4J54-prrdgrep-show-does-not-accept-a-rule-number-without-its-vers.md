---
trdd-id: YDII4J54
title: prrdgrep show does not accept a rule number without its version as the PRRD rule requires
column: todo
status: tasked
created: 2026-11-19T00:17:41+0100
updated: 2026-11-19T19:06:57+0100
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
- [ ] show G58, show 58 and show S58 print the current version of rule 58 (carried from TRDD-9T9I8K65).
- [ ] A number with no version that names no rule still exits 1 with the not-found message.
- [ ] Every other prrdgrep verb that takes a rule id (edit, set, show --json) accepts the same form, or this card lists the verbs that do not and why.
- [ ] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T00:17:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Design (2026-11-19)

Main-agent ruling: fix the tool, keep the rule text (rules/prrd-design-rules.md requires the bare number, and a citation with no version means the rule as it reads now). A bare number resolves to the one rule with that number whatever its letter and version. Only edit guards content with --expect; set has no --expect and is guarded by the document lock and staleness guard alone, so set given a bare number writes to the rule that carries that number now, as set given the full id does today. Duplicate card TRDD-9T9I8K65 is superseded by this one.
