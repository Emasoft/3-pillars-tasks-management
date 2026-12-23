---
trdd-id: IGH43G4R
title: header guard message can offer edit where the edit gate refuses
column: complete
status: archived
created: 2026-12-18T20:07:41+0100
updated: 2026-12-20T13:07:19+0100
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
approval-datetime: 2026-12-18T20:07:41+0100
---

# header guard message can offer edit where the edit gate refuses

From review of TRDD-XTWFDBEX, not run: the verb mode refusal in src/lib/pillar/trdd-header-guard.ts picks the edit wording from finished column lines alone. finishedRepairOf also checks the archived zone and the repairable header end. Make both use one test. Wording only, no write is let through.

## Notes

2026-12-18 third case from review: with a closing line of four dashes and a later --- line, set says the header may be repairable with edit, but edit refuses the fence line because the header parses.
- 2026-12-19 fixed and committed on fix/release-readiness, not released. The third case was reproduced by test (edit refuses, set offered it) and the archived case follows from the shared test but has no test of its own. 17 edit test files 641/641, typecheck, lint and bundle check clean. No full suite run.
- 2026-12-19 correction: the first test ran edit without --at-line, so edit was refused for that reason. Now it passes the line and matches the finished-card refusal; frozen-card-writes 72/72. Tests that name the old wording: only frozen-card-writes; no spec names it.
- 2026-12-19 the archived case, checked: through the CLI the header guard's archived wording is never reached, because the unparsed-card check answers first and already says the card is archived. A test pins that message (frozen-card-writes 73/73), but it would pass on the old header guard too, so it does not prove this change. The header guard's own archived branch has no test.
- 2026-12-20 fresh run: frozen-card-writes 73/73 pass at HEAD. Closed on that test; the header guard's own archived branch still has no test (noted 2026-12-19), a wording-only gap, no write is let through.

## Acceptance

- [x] with a four-dash closing line and a later --- line, set no longer offers edit where edit refuses, held by a test (box added 2026-12-20 by the main agent, the card had none; the archived branch of the guard stays untested)

## Approval log

- 2026-12-18T20:07:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T07:47:09+0100 — column → testing. fix committed, full suite not run yet.
- 2026-12-20T13:07:19+0100 — COMPLETE by main-agent@3-pillars-tasks-management. box held by frozen-card-writes 73/73; archived branch untested, disclosed.
