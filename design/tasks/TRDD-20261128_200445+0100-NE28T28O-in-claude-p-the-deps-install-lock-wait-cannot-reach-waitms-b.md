---
trdd-id: NE28T28O
title: In claude -p the deps install lock wait cannot reach waitMs because the session.start hook budget ends first
column: todo
status: tasked
created: 2026-11-28T20:04:45+0100
updated: 2026-11-28T20:04:45+0100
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
approval-datetime: 2026-11-28T20:04:45+0100
---

# In claude -p the deps install lock wait cannot reach waitMs because the session.start hook budget ends first

Found 2026-11-28 by the mods agent in change E of TRDD-P0F9IGRW (report reports_dev/mods-expert-developer-agent/20261128_194812+0100-p0f9-changeE.md, section New finding). $.clock.sleep counts toward the 10 s budget of a hook (mods-doc-mods-reference, Limits). In a non-interactive session (claude -p) the setup runs inside session.start, so a session that finds the deps install lock held by a live session is skipped by Claude Code after about 9 s of sleep: runs N1 and N2 logged 'session.start hook skipped: ran past its 10s budget' at 13.1 s (Claude Code 2.1.332, deps.lock.waitMs 60000, LOCK_POLL_MS 1000). lockGiveUpLine is never said there, and the kit row 'waited for 60 s, then gives up' passes only on the mock clock. Not changed by change E. Whether a budget applies to the interactive case (the setup runs from a timer after start returns) was not measured. Options: a waitMs under the budget in non-interactive sessions, or a wait done inside one $.process.run (time inside it is not counted); plus a tmux run to settle the interactive case. Mod code: only the mods-expert-developer agent changes it (PRRD G53.1).

## Approval log

- 2026-11-28T20:04:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
