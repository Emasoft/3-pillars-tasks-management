---
trdd-id: QWPRF6EA
title: Decide the cross-corpus semantics
column: complete
status: archived
created: 2026-11-09T23:15:06+0100
updated: 2026-12-03T14:14:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:06+0100
npt: [C5T5Q2YH]
eht: [F7EU6NKX]
labels: [kanbangrep, kgrep-e1]
implementation-commits: [9ca8a6c]
---

# Decide the cross-corpus semantics

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K06.
Template: T-SPIKE (plan rev 3, section 8)
## Done when
- [x] a doc fixes C12, the project grouping and the divergence text
## Steps
- (1) List the 22 cross-corpus and 8 within-corpus duplicate ids and their files.
  Gate: the table is in the report.
- (2) Check the 3P-CPY rules of the multiscope plan.
  Gate: each rule is mapped to a kanbangrep behaviour.
- (3) Decide.
  Gate: the decision is on the card.

## Approval log

- 2026-11-09T23:15:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:35:56+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium (steps 1-2)
- 2026-11-19T19:35:57+0100 — column → plan by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium (steps 1-2)
- 2026-11-19T19:35:57+0100 — column → dispatch by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium (steps 1-2)
- 2026-11-19T19:35:58+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium (steps 1-2)
- 2026-11-19T20:13:07+0100 — column → testing by main-agent@3-pillars-tasks-management. box 1 met by 9ca8a6c (decision doc)
- 2026-11-19T20:13:08+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main agent read the doc against K60, K30, K31, K38 and the research runs; advisor review applied before the commit
- 2026-12-03T14:14:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. box 1 met by 9ca8a6c, the decision doc; steps 1-3 all have their gate (report table, 3P-CPY mapping, decision on the card).

## Results (2026-11-19)

steps 1-2 done by fast-worker: 119 cross-corpus ids (plan 22; 113 from 10 sibling checkouts of mods-expert-developer, 6 LOCAL in-tree vs slug-dir), 12 within-corpus ids (plan 8), 6 3P-CPY rules mapped (03, 06 no mapping: kanbangrep writes nothing); tables in reports/fast-worker/20261119_193924+0100-QWPRF6EA-steps1-2.md; step 3 (decision) is the main agent's
correction to the line above: cross-corpus = 119 raw / 6 excluding the 10 sibling git worktrees of two mods-expert-developer repos (all 10 checked with git rev-parse --git-common-dir); a different corpus population than the plan's 22/8, not directly comparable; 3P-CPY: 4 mapped (01, 02, 04, 05, partly), 2 no mapping (03, 06: write rules; kanbangrep writes no card, only its derived store, plan rev 3 C16 line 175)
second correction (supersedes the two lines above on counts): cross-corpus is 119 (every dir a corpus) / 94 (worktrees of one git repo grouped) / 6 (all 10 mods-expert-developer dirs dropped, a lower bound); which applies is the step-3 choice; within-corpus 12; 3P-CPY 4 mapped, 2 no mapping (03, 06)

## Decision (main agent, 2026-11-19)

Step 3 done by the main agent in 9ca8a6c: design/specs/kanbangrep/cross-corpus.md fixes C12, the project grouping and the divergence text. Project = checkout root (K38 already excludes linked worktrees, checked: the 8 mods-expert-developer siblings have a .git file). Duplicate ids resolve per corpus, last copy in the K30 walk, own corpus first and sibling only when absent (as trddgrep, K60 parity). next and blocked show one row per id per corpus (C12 amended; the trddgrep split is TRDD-I9WKZKLN). A read meeting copies with different bytes warns, naming every path; get prints SAME or DIVERGES. 3P-CPY: 01, 02, 04, 05 adopted for reads; 03, 06 not applicable. A first draft used one global walk with the launch corpus last; it broke K60 parity and was dropped before the commit.
