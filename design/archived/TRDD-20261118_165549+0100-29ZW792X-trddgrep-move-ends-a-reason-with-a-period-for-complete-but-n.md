---
trdd-id: 29ZW792X
title: trddgrep move ends a reason with a period for complete but not for backburner
column: complete
status: archived
created: 2026-11-18T16:55:49+0100
updated: 2026-11-19T22:22:35+0100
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
approval-datetime: 2026-11-18T16:55:49+0100
implementation-commits: [d63c20c]
---

# trddgrep move ends a reason with a period for complete but not for backburner

## Issue
Seen by the main session on 2026-11-18 with the trddgrep on PATH (`~/.local/bin/trddgrep`, the copy of the ai-maestro repository). `trddgrep move <id> complete --reason "<text>."` writes the approval-log line "COMPLETE by <owner>. <text>.." (the four TRDDs archived in commit 56a8cb1 end in two periods: TRDD-TH0E6PR9 line 42, TRDD-BBWS28YG line 40, TRDD-7AKJPQI0 line 38, TRDD-DCAM2WGC line 38). `trddgrep move <id> backburner --reason "<text>"` writes "column → backburner by <owner>. <text>" with no period added (TRDD-7GHP3BID line 47, commit 4823c5b). So a writer cannot know whether to end a reason with a period: one kind of move doubles it, another leaves the sentence open. Only these two kinds of move were seen.
## Task
Decide where the fix goes: the trddgrep of the ai-maestro repository is not this project's code, so a change there is the USER's routing (an issue on that repository, or the copy this plugin will ship, see TRDD-53GAE0MO). The fix itself: one rule for every kind of move, adding a period only when the reason does not already end in one. Until then, writers of this project end no reason with a period and accept the open sentence on moves other than `complete`.
## Acceptance
- [x] The USER's routing of the fix is recorded here.
- [x] Every kind of move writes a reason that ends in exactly one period, whether or not the given reason ended in one, shown by a run of each kind.

## Approval log

- 2026-11-18T16:55:49+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:41:09+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. routing recorded, both sites read, dispatched to fast-worker haiku high in a worktree
- 2026-11-19T21:41:11+0100 — column → plan by main-agent@3-pillars-tasks-management. routing recorded, both sites read, dispatched to fast-worker haiku high in a worktree
- 2026-11-19T21:41:13+0100 — column → dispatch by main-agent@3-pillars-tasks-management. routing recorded, both sites read, dispatched to fast-worker haiku high in a worktree
- 2026-11-19T21:41:15+0100 — column → dev by main-agent@3-pillars-tasks-management. routing recorded, both sites read, dispatched to fast-worker haiku high in a worktree
- 2026-11-19T22:22:34+0100 — column → testing by main-agent@3-pillars-tasks-management. move-reason-period 22/22 plus cross-scope-refs, janitor-contracts, move-gate, no-aimaestro-writes, positional-args and write-verbs-parse-error each alone, counts read from the merge worker's report
- 2026-11-19T22:22:34+0100 — column → ai_review by main-agent@3-pillars-tasks-management. the trdd-store diff equals the reviewed patch; no other builder takes a caller reason
- 2026-11-19T22:22:35+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both boxes met; the why?. and two-period cases are listed for the USER.

## Routing (2026-11-19)

Main agent: the fix goes into this plugin's own trddgrep. Routing rests on the USER order of 2026-11-18 quoted on TRDD-0NOVKVWW ("migrate all 3-pillars tools into the plugin, so that it will be self-contained"); the ai-maestro copy is not touched. Read by the main session in src/lib/trdd-store.ts: the archive path (~2095-2096) adds a period after the reason, so a reason ending in one gets two; the column-move path (~1484) adds none. Dispatched to fast-worker (haiku high) in worktree .claude/worktrees/w-29ZW792X: one helper, used by every approval-log builder, test first.

## Result (2026-11-19)

Box 1: the routing above is the main agent's, derived from the USER order of 2026-11-18 quoted on TRDD-0NOVKVWW; no USER answer was given on this card. Box 2: d63c20c adds reasonTail in src/lib/trdd-store.ts, used by all five Approval log builders (APPROVED, REFUSED, column move, STATE-by archive, ARCHIVED as-is); tests/move-reason-period.test.mjs runs every move kind with and without a final period, 22/22, 12 of them fail on the old dist by the worker's before-run. Literal to the card's rule and flagged for the USER: a reason ending in ? or ! gets a period after it (why?.), and a reason that already ends in two periods keeps both.
