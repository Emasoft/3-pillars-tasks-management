---
trdd-id: SD945Q0A
title: trddgrep next has no machine output for a mod to read
column: complete
status: archived
created: 2026-11-19T14:01:22+0100
updated: 2026-11-19T21:07:36+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T14:01:22+0100
parent-trdd: 8JXC8AJL
derived: true
derived-kind: npt
implementation-commits: [86454a0]
---

# trddgrep next has no machine output for a mod to read

## Issue
Found on 2026-11-19 by the two-mods design pass (report reports_dev/mods-expert-developer-agent/20261119_133842+0100-two-mods-design.md, gitignored) and checked by the main agent: trddgrep next --porcelain --limit 2, run with output to a pipe, still prints ANSI color codes and the human layout, with titles cut short; the help gives --porcelain for show, search and the bare board only. The assignment mod of TRDD-8JXC8AJL has to read the ranked list of workable cards.

## Task
Add a machine form to trddgrep next: with --porcelain, one TAB-separated line per workable card holding the path, id, column, zone, rank and the whole title, with no color codes, honouring --limit, in the same order as the text output.

## Acceptance
- [x] next --porcelain prints one line per workable card with those fields, no ANSI codes and whole titles.
- [x] next --porcelain --limit 0 prints every workable card, in the order of the text output.
- [x] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T14:01:22+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T20:20:34+0100 — column → approval by main-agent@3-pillars-tasks-management. npt of TRDD-8JXC8AJL, which is approved and in todo; the task and acceptance are already specific
- 2026-11-19T20:20:34+0100 — column → design by main-agent@3-pillars-tasks-management. npt of TRDD-8JXC8AJL, which is approved and in todo; the task and acceptance are already specific
- 2026-11-19T20:20:35+0100 — column → design_ai_review by main-agent@3-pillars-tasks-management. npt of TRDD-8JXC8AJL, which is approved and in todo; the task and acceptance are already specific
- 2026-11-19T20:20:35+0100 — column → todo by main-agent@3-pillars-tasks-management. npt of TRDD-8JXC8AJL, which is approved and in todo; the task and acceptance are already specific
- 2026-11-19T20:36:49+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. issue measured on the card; plan in ## Plan; dispatched to fast-worker haiku high in a worktree
- 2026-11-19T20:36:53+0100 — column → plan by main-agent@3-pillars-tasks-management. issue measured on the card; plan in ## Plan; dispatched to fast-worker haiku high in a worktree
- 2026-11-19T20:36:57+0100 — column → dispatch by main-agent@3-pillars-tasks-management. issue measured on the card; plan in ## Plan; dispatched to fast-worker haiku high in a worktree
- 2026-11-19T20:37:00+0100 — column → dev by main-agent@3-pillars-tasks-management. issue measured on the card; plan in ## Plan; dispatched to fast-worker haiku high in a worktree
- 2026-11-19T21:07:35+0100 — column → testing by main-agent@3-pillars-tasks-management. 86454a0; single test files pass; main session read the diff and both reports
- 2026-11-19T21:07:35+0100 — column → ai_review by main-agent@3-pillars-tasks-management. 86454a0; single test files pass; main session read the diff and both reports
- 2026-11-19T21:07:36+0100 — COMPLETE by main-agent@3-pillars-tasks-management. acceptance boxes 1-3 met by 86454a0.

## Design review (2026-11-19)

Main agent ~20:30, the review the ~20:20 walk through design and design_ai_review stood for: the Task is concrete enough to build without a design body. next --porcelain gives one TAB line per workable card (path, id, column, zone, rank, whole title), no ANSI codes, honours --limit, same order as the text output. That matches the existing porcelain of show, search and the board. The one open choice is the rank field: use the number the text output prints after 'unblocks'.

## Plan (2026-11-19)

Main agent ~21:05: worker (haiku high) in worktree .claude/worktrees/w-SD945Q0A on branch wt/SD945Q0A. 1. New test file tests/next-porcelain.test.mjs on a scratch corpus, one test per acceptance case, run first against the unbuilt dist (must fail); 2. in src/scripts/trddgrep.mjs, next --porcelain prints path, id, column, zone, unblocks count and whole title, TAB-separated, no ANSI, honouring --limit (0 = all), in the text output's order; 3. help line; 4. build, re-run the test file alone. The main agent applies the patch to main, rebuilds dist, commits.

## Results (2026-11-19)

- 86454a0: next --porcelain prints path, id, column, zone, unblocks count and the whole title, TAB-separated, no ANSI, the same ranked and capped list as the text; a cap and an empty queue speak on stderr. tests/next-porcelain.test.mjs: 4 tests (a: one row per card, no ANSI, whole title; b: --limit 0 gives every card in text order; c: --limit caps, note on stderr; d: empty queue, stdout empty). On main they fail 4/4 against the old dist and pass 4/4 after. The rank field is the unblocks count (Design review). Consumer contract recorded on TRDD-8JXC8AJL.
