---
trdd-id: 3QXDD87D
title: an agent can claim the mandate of a manager and nobody can correct it
column: testing
status: tasked
created: 2026-12-27T00:13:08+0100
updated: 2026-12-27T13:19:26+0100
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
approval-datetime: 2026-12-27T00:13:08+0100
---

# an agent can claim the mandate of a manager and nobody can correct it

Issue 77 of the repository (from the janitor project, 0.5.0). new --authority manager from a main agent writes mandated-by: manager and approved: true; set and edit refuse to correct it. Issue 36 closed the same gap for the USER only.

## Acceptance

- [x] an authority that the author does not hold is refused at new, for every title, held by a test
- [x] a guarded way lowers a false mandate, writes who and why into the Approval log, never raises one, and refuses an archived card, held by tests
- [ ] issue 77 is answered after the release

## Design

Tried with 0.5.0 on 2026-12-27: a main-agent author is let through with --authority manager, chief-of-staff and orchestrator, and each card says approved: true; only user is refused. With --min-approval of the same title the card passes its own floor, so this is a way around the approval and not only a wrong word.
1. A main-agent author holds no title, so new takes from it only --authority none. The titles belong to an author of the form name#id, whose word is still not proved; that proof is the guarantor contract (TRDD-BKF4CA49). The refusal says so and names what to do: leave --authority out; with a floor above none the card becomes a proposal.
2. set <id> mandated-by <lower title> --approver <who> --reason <text> lowers a mandate, as set does for the approval floor with the same two options. Never upwards or sideways, never without a reason, never a value that is no title. It writes one line into the Approval log and touches no other field. It works on an archived card, as the log does. Where the lower title does not reach the floor of the card, the write goes through and says so in its line, because a false claim left standing is worse; the linter then has to report a card that is approved below its floor (look first whether it does).
2026-12-27, open points decided by the main agent: an author user may name any title, since the USER stands above all of them. A mandated-by that is no title at all may be lowered to none, and to nothing else. The refusal for an archived card names this one exception.

## Notes

2026-12-27, correction by the main agent: point 2 of the design let the command change an archived card, and it was built so in d9704ac1. That broke the ruling of the USER of 2026-09-24 that an archived TRDD never changes, by which two earlier requests were closed (TRDD-47AQV1IG, TRDD-S9CRV1XS). It is taken out before any release: an archived card is refused. The false claim on an archived card of the janitor stays; whether the USER wants an exception is asked on TRDD-9HD4MKSC.

## Approval log

- 2026-12-27T00:13:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T13:19:26+0100 — column → testing by main-agent@3-pillars-tasks-management. built in d9704ac1 and 313b3f1d; waits for the release and the answer on its issue. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
