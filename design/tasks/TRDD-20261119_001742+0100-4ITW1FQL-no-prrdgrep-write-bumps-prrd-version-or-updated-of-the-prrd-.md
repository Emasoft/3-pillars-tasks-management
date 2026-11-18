---
trdd-id: 4ITW1FQL
title: no prrdgrep write bumps prrd-version or updated of the PRRD though the reference says every edit bumps them
column: todo
status: tasked
created: 2026-11-19T00:17:42+0100
updated: 2026-11-19T00:49:40+0100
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
approval-datetime: 2026-11-19T00:17:42+0100
---

# no prrdgrep write bumps prrd-version or updated of the PRRD though the reference says every edit bumps them

## Issue
Measured on a scratch corpus made by `prrdgrep init` in the session scratchpad, 2026-11-19, main session: after two adds, a delete, a letter flip and a revise, the frontmatter still held `prrd-version: 0.1` and the `updated:` time of `init`. `rules/references/prrd-design-rules-full.md` line 40 says `prrd-version` is bumped on every edit and line 344 tells the editor to bump it and update `updated:`; whether `edit` can reach a frontmatter line was not tested.
Correction (2026-11-19): the frontmatter was read twice, after three adds, and after four adds, two deletes, one blank-line removal, one letter flip and one revise (plus a refused flip and a refused revise); both times `prrd-version: 0.1` and the `updated:` of `init`. The worker of TRDD-PE8YA3Z1 measured the same in its own scratch corpus.
## Task
Decide who bumps them (the tool on each write, or the editor with a documented verb), make the code and the reference agree, and test it.
## Acceptance
- [ ] After any write, prrd-version and updated are what the reference says.

## Approval log

- 2026-11-19T00:17:42+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
