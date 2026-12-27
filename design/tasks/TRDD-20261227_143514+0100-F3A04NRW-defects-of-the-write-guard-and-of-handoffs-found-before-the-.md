---
trdd-id: F3A04NRW
title: defects of the write guard and of handoffs found before the release after 0.5.0
column: testing
status: tasked
created: 2026-12-27T14:35:14+0100
updated: 2026-12-27T23:03:38+0100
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
approval-datetime: 2026-12-27T14:35:14+0100
---

# defects of the write guard and of handoffs found before the release after 0.5.0

Found by the review of the release candidate on 2026-12-27; each is cross-checked before it is fixed. Guard: a report whose text only mentions a card is refused when its path holds a variable; reading through the plugin's own tool path or launcher is refused; a script is read as if it ran in the session folder; a shell option with a word of its own hides the script; a sourced file over 16 KiB makes reads fail; a long run of dots takes seconds; the hint fires for a search word and for parallel reads; a claude option before plugin hides the command. Handoffs: with a linked design folder it says that no TRDD is in work.

## Acceptance

- [x] each confirmed case is held by a test, and what the guard cannot see is said in the README

## Notes

2026-12-27, decided by the main agent: a command that sources a long file (over 16 KiB) or one whose writes cannot be placed, and reads design in the same call, stays refused. A first fix followed functions, aliases and the last word of each command through several hundred lines; that is too much for a security check, and the refusal says how to go on (read in one command, write in another).
2026-12-27: release 0.5.0 passed that command (source of a long file and a read of design in one call), so its refusal is a step back in convenience, taken on purpose. The points 1, 2, 3 and 10 are regressions too and have to be fixed before the release.
2026-12-27: eleven of the twelve faults are fixed (one of them by its words alone), by the mods expert, each with a test that was red first but for two (the right cut of dots, and mkdir in front of a report at the level of the hook). Whether Claude Code on Windows gives a path with backslashes was not seen. Nothing was tried in a live session yet.

## Approval log

- 2026-12-27T14:35:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:01:08+0100 — column → dev by main-agent@3-pillars-tasks-management. a fix found by the release review or issue 78, small enough to need no design round. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
- 2026-12-27T23:03:38+0100 — column → testing. built; the guard, hint and handoff tests pass, the full suites run on the release copy.
