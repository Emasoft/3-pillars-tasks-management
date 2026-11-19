---
trdd-id: YDII4J54
title: prrdgrep show does not accept a rule number without its version as the PRRD rule requires
column: dev
status: tasked
created: 2026-11-19T00:17:41+0100
updated: 2026-11-19T19:12:23+0100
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
- 2026-11-19T19:12:23+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high

## Design (2026-11-19)

Main-agent ruling (revised 2026-11-19): fix the tool, keep the rule text (rules/prrd-design-rules.md requires lookups to accept the bare number, and a citation with no version means the rule as it reads now). show and show --json resolve a bare number (or G58/S58) to the one rule with that number at its current version. edit accepts the bare form too, because its --expect guards the content. set does NOT: a full id pins the version, and that pin is the only staleness guard set has (it has no --expect), so set given a bare number refuses with exit 2 and names the full-id form. Duplicate card TRDD-9T9I8K65 is superseded by this one.
