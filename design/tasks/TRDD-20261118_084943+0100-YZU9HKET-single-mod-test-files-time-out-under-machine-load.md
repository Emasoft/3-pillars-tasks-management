---
trdd-id: YZU9HKET
title: Single mod test files time out under machine load
column: backburner
status: tasked
created: 2026-11-18T08:49:43+0100
updated: 2026-11-18T08:58:34+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:43+0100
---

# Single mod test files time out under machine load

## Issue

On 2026-11-18 a first run of `switches.test.ts` and `debug-log.test.ts` (each alone, on a staged copy, `claude plugin test`) failed three tests with "timed out after 5000 ms" while the load average of the machine was above 40. A second and a third run of the same tree passed every test in under two seconds. The cause was not isolated (by the report of the agent that ran them).

## Task

Decide how a timeout is told from a real failure in a single-file run (a longer per-test timeout for these files, a rerun rule in the test recipe, or a check of the load before the run), and write it where the recipe lives.

## Acceptance

- [ ] The recipe says how a timeout failure is read, and the two files pass under load or report the load as the reason.

## Approval log

- 2026-11-18T08:49:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:34+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
