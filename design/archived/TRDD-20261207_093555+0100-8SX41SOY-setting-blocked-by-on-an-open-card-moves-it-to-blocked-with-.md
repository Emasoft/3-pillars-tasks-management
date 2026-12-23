---
trdd-id: 8SX41SOY
title: setting blocked-by on an open card moves it to blocked with its pre-block column
column: complete
status: archived
created: 2026-12-07T09:35:55+0100
updated: 2026-12-23T01:35:39+0100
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
approval-datetime: 2026-12-07T09:35:55+0100
npt: []
relevant-rules: [81, 82, 83, 84]
implementation-commits: [555bb13]
---

# setting blocked-by on an open card moves it to blocked with its pre-block column

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. set <id> blocked-by [...] on a todo card exits 0 and leaves column todo; only lint reports GRAPH-BLOCKED-NOT-BLOCKED afterwards (src/lib/trdd-graph.ts:624). Fix: the write verb moves the card to blocked and records pre-block-column, or refuses with the move to run.

## Design

- Plan (main agent 2026-12-07): when set writes a non-empty blocked-by on a card not in blocked, the same write moves the card to blocked through the move path (records pre-block-column, zone unchanged), or, if the move cannot run inside set, set refuses and names the move command. Clearing blocked-by stays a move with --clear-blocker. Tests on a scratch corpus. Line numbers in the audit report are re-read before the change.
- Main agent 2026-12-07: read the new block (src/lib/trdd-store.ts:1813-1853); advanceColumn itself is unchanged (555bb13 touches only that block and two lines of the set verb). Follow-up defect TRDD-UALRVLPL: a blocker that is already done parks the card anyway. The worker broke the tool contract (sed, grep, head, a python heredoc to write the test).
## Notes

- 2026-12-07: TRDD-UALRVLPL (5804665) changed this card's behaviour: set blocked-by naming a done card or free text (which lint reports as unknownBlocker) is now refused, not parked; two tests here were flipped to match.
- 2026-12-07: each automatic park leaves a BLOCKED-WITHOUT-PROBE lint error (TRDD-B0YBI1GC); this card cannot leave testing until that is settled.
- 2026-12-20 fresh run of the behaviour, branch build, scratch corpus /tmp/3p-staff/g6 (two cards minted with new, both backburner): set <child> blocked-by [<blocker>] exit 0, printed 'moved to blocked: column backburner -> blocked; blocked-by is set, so the card waits in blocked'; the child's header then read column blocked, blocked-by [<blocker>], pre-block-column backburner; lint of that corpus exit 1 with ONE finding, BLOCKED-WITHOUT-PROBE on the child (error). So the card's promise holds on this build and the side effect noted above is still live: every automatic park raises that error until TRDD-B0YBI1GC (backburner, not started) decides whether a probe can be demanded of a card parked by a card id. The card stays in testing; it has no Acceptance section, so a move to complete would be refused until promises are added. Not covered here: the done-blocker refusal (that is TRDD-UALRVLPL), a card in a column other than backburner.
- 2026-12-20 correction of the note above: TRDD-B0YBI1GC is no longer backburner and not started; it is in todo with a design note for an automatic probe on a single local card blocker and a verified grammar (no code yet).
- 2026-12-23 main agent: verified on the current build with scratch cards: from backburner, todo, dev, testing and human_review the card moved to blocked with that column in pre-block-column, and lint of the corpus gave 0 errors. The four test files on blockers pass, 28 of 28. The hold of 2026-12-07 is lifted for one blocker by the probe that TRDD-B0YBI1GC writes. With two or more blockers BLOCKED-WITHOUT-PROBE still fires; that is the rest of TRDD-B0YBI1GC, not of this card.

## Acceptance

- [x] set blocked-by with an open card moves a card from any open column to blocked, in one write, and records that column in pre-block-column; tests hold it
- [x] a card parked so on one local card has no lint error

## Approval log

- 2026-12-07T09:35:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T11:59:41+0100 — column → approval. golden rule 83 gap from the IOD5AQG0 audit; plan on the card; go-on-yourself in force.
- 2026-12-07T11:59:42+0100 — column → design. golden rule 83 gap from the IOD5AQG0 audit; plan on the card; go-on-yourself in force.
- 2026-12-07T11:59:43+0100 — column → design_ai_review. golden rule 83 gap from the IOD5AQG0 audit; plan on the card; go-on-yourself in force.
- 2026-12-07T11:59:44+0100 — column → todo. golden rule 83 gap from the IOD5AQG0 audit; plan on the card; go-on-yourself in force.
- 2026-12-07T11:59:45+0100 — column → verify_assumptions. golden rule 83 gap from the IOD5AQG0 audit; plan on the card; go-on-yourself in force.
- 2026-12-07T11:59:45+0100 — column → plan. golden rule 83 gap from the IOD5AQG0 audit; plan on the card; go-on-yourself in force.
- 2026-12-07T11:59:46+0100 — column → dispatch. golden rule 83 gap from the IOD5AQG0 audit; plan on the card; go-on-yourself in force.
- 2026-12-07T11:59:46+0100 — column → dev. golden rule 83 gap from the IOD5AQG0 audit; plan on the card; go-on-yourself in force.
- 2026-12-07T12:10:05+0100 — column → testing. code committed 555bb13; four single test files green.
- 2026-12-23T01:35:35+0100 — column → ai_review. run again on the current build from five columns, 28 of 28 tests pass.
- 2026-12-23T01:35:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. reviewed the behaviour and its tests; what is left for several blockers is on B0YBI1GC.
