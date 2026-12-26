---
trdd-id: 3ADY4QB5
title: a terminal card cannot retire a stale npt so ORDER-NPT-VIOLATED never clears
column: cancelled
status: archived
created: 2026-11-19T12:15:54+0100
updated: 2026-12-26T03:19:08+0100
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
approval-datetime: 2026-11-19T12:15:54+0100
blocked-by: []
---

# a terminal card cannot retire a stale npt so ORDER-NPT-VIOLATED never clears

## Issue
Reported 2026-11-19 by the llm-externalizer session, about its archived card SWNIIFTF (column complete, in the llm-externalizer corpus), whose npt names two cards still in todo. That card's own dated note says those cards are no longer needed for its box. `trddgrep validate` reports ERROR ORDER-NPT-VIOLATED, and `trddgrep fix --dry-run` finds nothing to repair. ORDER-NPT-VIOLATED (src/lib/trdd-doctor.ts, about lines 1449-1468) fires while an npt card is not in TERMINAL_DONE, which is complete|completed|published|live|superseded (src/lib/trdd-vocabulary.ts:41); cancelled is not in it. Step 12 of the TRDD rules freezes a terminal card except for updated: and superseded-by:, and move refuses an archived card. So when the npt cards still carry live work of their own, nothing can clear the error.

## Task
Design and build a structured way for a terminal card to retire an npt entry, with a reason recorded in its Approval log, allowed by step 12, and honoured by ORDER-NPT-VIOLATED. Never key the rule on the wording of a prose note.

## Acceptance
- [ ] A trddgrep verb or flag retires one npt id on a terminal card, writes an Approval log line with the reason, and is refused on a non-terminal card.
- [ ] ORDER-NPT-VIOLATED skips a retired id, and a test covers both the retired and the not-retired case.
- [ ] The step-12 exception list in the shipped TRDD rules text names the retirement.

## Approval log

- 2026-11-19T12:15:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T13:38:13+0100 — column → blocked by main-agent@3-pillars-tasks-management. waits for the USER ruling on writes to archived cards; see section Design
- 2026-12-19T10:14:16+0100 — column → backburner. decided (c): no retire verb; verb routes closed by DHFJ9WSD; reopen if the reported state is reproduced. Cleared blocked-by (--clear-blocker override).
- 2026-12-26T03:19:08+0100 — CANCELLED by main-agent@3-pillars-tasks-management. the USER ruled on 2026-09-24 that an archived TRDD never changes; the GitHub issue behind it was closed as not planned by that ruling.

## Design

- Reproduced on 2026-11-19 (report reports_dev/sonnet-worker/20261119_133512+0100-3ady-repro.md, gitignored). Two verb-only routes give an archived complete parent that ORDER-NPT-VIOLATED flags: an npt child moved to cancelled, or a recorded successor. Both are a mismatch between lint and the completion gate, now TRDD-DHFJ9WSD. The reported state (npt children still in todo, no successor) was not reproduced: with such children `move complete` is refused, so that card came from a path not tested (completed before the gate, a hand edit, another tool, or an npt added after archival).
- Every write verb refuses an archived card, the Approval log included (archivedWriteRefusal in src/lib/pillar/trdd-candidate.ts, owner ruling of 2026-09-24 that archived cards are immutable). So the first acceptance box cannot be met on an archived card without the USER ruling on it.
- Question for the USER: for an archived card whose npt still names live cards, choose (a) a retire verb that writes to archived cards, a narrow exception to the immutability ruling; (b) lint reports ORDER-NPT-VIOLATED on an archived parent as a warning, since nothing can repair it; (c) it stays an error. Proposed: (b), because it writes nothing to history and leaves the live children on the board.
2026-12-18 main agent: record the USER answer to the question above as one line starting exactly "- USER ruling:" or the blocker probe will not see it. An answer about path redaction (TRDD-B96KOJGE) does not answer this card.

## Notes

- 2026-12-19 DECIDED by the main agent under the standing order of 2026-12-13 (decide on verified facts, never relax quality gates): option (c), ORDER-NPT-VIOLATED stays an error and no retire verb is built. Facts: (1) the two verb-only routes reproduced on 2026-11-19 (npt child cancelled, recorded successor) came from the mismatch with the completion gate, closed by TRDD-DHFJ9WSD in b79def7, so they no longer yield an archived parent with an open npt; (2) the reported state (live npt children, no successor) was never reproduced; (3) (b) turns an error into a warning, a relaxation of a quality gate; (a) is an exception to the owner ruling of 2026-09-24 that archived cards are immutable, and the USER alone may grant it. The one case in this corpus (archived P3A58658, npt P0F9IGRW blocked in tasks/) clears when P0F9IGRW reaches a closing column. This is NOT a USER ruling: the line the blocker probe looks for is not written. Acceptance boxes stay unticked (nothing built). Reopen if a route to the reported state is found.
- 2026-12-26: Decided by the main agent, whom the USER told on 2026-12-25 to decide all issues on verified facts: option (c). A verb that retires an entry of an archived TRDD would write in the archive. The finding goes away by itself when the open prerequisite is completed, and until then it says something true.
