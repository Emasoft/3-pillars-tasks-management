---
trdd-id: 9WAVSETD
title: A card writer can lower the approval requirement of a card
column: complete
status: archived
created: 2026-12-18T13:04:25+0100
updated: 2026-12-25T08:01:57+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T13:04:25+0100
implementation-commits: [c7dfb5d2]
---

# A card writer can lower the approval requirement of a card

Found by the BIARK6KN code review 2026-12-18 (observed, also before fc7f697). min-approval-requirement is not a guarded field. Current decision (main agent, replaces never lower): see the Notes section. Report in reports_dev/code-reviewer of 2026-12-18.

## Notes

2026-12-18 reproduced on a scratch card, set user to none exits 0. No test or src caller lowers it. Policy (main agent): fill or raise is free; lowering is refused by set and edit unless --approver user and --reason are given, which write an Approval log line. --approver is not authenticated, so this records who lowered it and does not prevent a false claim.
2026-12-18 scope of the fix: set and edit have no --approver or --reason today (move has them), so both flags must be added. Library editTrdd can also change the field and must refuse lowering too (read from the code, not reproduced). The policy needs a design before dev.
2026-12-18 caveat of the policy: --approver is not authenticated, so it is no user gate. An agent passes --approver user only on an actual order of the user, quoted in --reason.

## Design

- 2026-12-25, replaces the notes above where they differ. The header guard, which every write of a TRDD passes, compares the authority the header asked for with the one the new header asks for; the retired approval-tier counts as what it meant. A lower one is refused, also an empty field, a field taken away and a word that is no authority. The one way through is set <id> min-approval-requirement <authority> --approver user --reason <what the user said>, and the Approval log gets the line. edit has no such option: it always refuses and names set. Filling and raising stay free.

## Acceptance

- [x] set and edit refuse to lower it, empty it or take it away, also from the retired number and in a damaged header, and write nothing
- [x] with --approver user and --reason set lowers it and the Approval log says from what, to what and why; another approver or no reason is refused
- [x] filling, raising and repairing a word that is no authority stay free; the help and the field reference say the rule

## Evidence

- 2026-12-25: on the build of 0.4.0 set and edit lowered user to none with exit 0; on the new build both exit 2 and the TRDD is unchanged. tests/approval-floor-lowering.test.mjs, 5 tests, pass; 300 tests of the files about the header guard, approvals, set, move and finished TRDDs pass.

## Approval log

- 2026-12-18T13:04:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T13:14:23+0100 — column → design. needs a design before dev.
- 2026-12-25T08:01:57+0100 — COMPLETE by main-agent@3-pillars-tasks-management. designed, built and tested in one step; it ships with the release after 0.4.0. Skipped design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
