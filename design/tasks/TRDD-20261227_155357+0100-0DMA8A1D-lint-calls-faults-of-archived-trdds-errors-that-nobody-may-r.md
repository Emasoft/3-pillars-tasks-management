---
trdd-id: 0DMA8A1D
title: lint calls faults of archived TRDDs errors that nobody may repair
column: testing
status: tasked
created: 2026-12-27T15:53:57+0100
updated: 2026-12-27T20:39:31+0100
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
approval-datetime: 2026-12-27T15:53:57+0100
---

# lint calls faults of archived TRDDs errors that nobody may repair

Issue 78 on GitHub (2026-12-27, from the janitor project): `lint --min-severity error` can never pass on a board where an archived TRDD carries BODY-STATE-CLAIM, ORDER-NPT-VIOLATED or DANGLING-REF, because no verb may write an archived TRDD (order of the USER, 2026-09-24). This project has the same: P3A58658, archived complete, names P0F9IGRW, which is open. And a line `**Column:** dev → human_review`, which tells how the TRDD moved, is read as a claim of where it is.

## Design

- On a TRDD in archived/ the three rules are warnings, as TERMINAL-WITHOUT-CHECKLIST and TERMINAL-WITH-OPEN-BOX already are. They stay visible. Everywhere else they stay errors, and MANDATE-FORGED stays an error everywhere.
- So that nothing slips through by being archived: a move into a finished column, or into archived/, is refused while the body claims another state, with the line and the way to put it right. The same for superseded-by and supersedes that name no TRDD, which nothing checked until now. An open npt is refused at the move already. This lowers a check, against the answer to issue 48, and it refuses moves that passed before; the answer to issue 78 says both.
- A line with an arrow between two known states is history, not a claim.
- Not done: an exception for the word that names a command of another project in superseded-by. It stays a finding.

## Acceptance

- [x] on an archived TRDD the three rules are warnings, and on any other they are errors, held by a test
- [x] a move that would freeze a TRDD whose body claims another state, or that names a dead replacement, is refused with nothing changed, held by a test
- [x] a line that tells a change of column gives no finding and is not taken out by fix, held by a test
- [ ] issue 78 is answered after the release

## Approval log

- 2026-12-27T15:53:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:01:13+0100 — column → dev by main-agent@3-pillars-tasks-management. a fix found by the release review or issue 78, small enough to need no design round. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
- 2026-12-27T20:39:31+0100 — column → testing. built; the single test files pass, the full suites run on the release copy.
