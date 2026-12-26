---
trdd-id: MQP1HTX3
title: An empty corpus reads as every card waits and a drafts-only design folder cannot be validated
column: complete
status: archived
created: 2026-11-18T08:49:44+0100
updated: 2026-12-26T09:15:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:44+0100
implementation-commits: [cc66ec1e]
---

# An empty corpus reads as every card waits and a drafts-only design folder cannot be validated

## Issue

Probe of 2026-11-18 (two throwaway folders, this plugin's bundles and the tools on PATH, without the index): in a project whose `design/` folder holds only `requirements-drafts/` with one draft, `trddgrep next` exits 0 with "NOTHING IS READY — every open card waits on another", which is false for a corpus with no card; `validate` and `lint` exit 2 ("scanned 0 TRDDs ... refusing to certify a corpus it never read"); `prrdgrep` and `specgrep` exit 2. Since commit 7e14520 the first saved draft creates exactly such a folder in a project that had no `design/`.

## Task

Say what the tools answer on a corpus with no card (a message that says so, and an exit code a caller can tell from a failure), and make the first save of a draft leave the tools in a state they describe correctly.

## Acceptance

- [x] `next`, `validate` and `lint` on a drafts-only design folder print what is true and exit with a documented code; a test holds it.

## Notes

- 2026-12-26: next says that there is no TRDD (exit 0), that every TRDD is closed, or that no open one waits on another; validate and lint exit 2 on a folder with no TRDD, because they certify nothing they did not read.

## Approval log

- 2026-11-18T08:49:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:35+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
- 2026-12-26T09:15:15+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
