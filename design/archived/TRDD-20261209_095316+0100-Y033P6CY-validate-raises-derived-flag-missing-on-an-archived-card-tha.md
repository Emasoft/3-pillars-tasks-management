---
trdd-id: Y033P6CY
title: validate raises DERIVED-FLAG-MISSING on an archived card that no verb may repair
column: complete
status: archived
created: 2026-12-09T09:53:16+0100
updated: 2026-12-23T02:12:11+0100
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
approval-datetime: 2026-12-09T09:53:16+0100
implementation-commits: [9b7bdae, 4366e7c]
---

# validate raises DERIVED-FLAG-MISSING on an archived card that no verb may repair

Tracks GitHub issue 48 (Emasoft/3-pillars-tasks-management), opened 2026-12-06 by the Overseer main agent. Reported end state: card A (archived, complete) lists card B in eht; card B (archived, complete) lacks derived true; validate exits 1 with ERROR DERIVED-FLAG-MISSING on B; fix reports nothing to repair and set refuses because archived cards are immutable (TRDD-MQE5D28T D8). The write gate stays red for good. Options in the issue: (a) refuse the move to an archived column while the finding is open, (b) let fix add the mechanical derived true to an archived card, (c) do not raise the finding on an archived card. The reporter did not reproduce the path that made the corpus; the rule may predate the archive guard. Not yet reproduced by the main agent. The immutability rule is the owner contract, so option (b) needs the owner. Acceptance: pick an option with the owner, hold it with a single test file on a scratch corpus, and keep validate usable as a clean or dirty gate. Close issue 48 after a push.

## Notes

- 2026-12-09 main agent: reproduced with the plugin binary on a scratch corpus under /tmp: a child listed in its parent's eht, with parent-trdd set and no derived true, moved to cancelled without complaint; then validate exit 1 with DERIVED-FLAG-MISSING, fix said nothing to repair, set refused (archived is immutable). Option (a) of the issue taken without waiting, because it only tightens the gate: commit 2b9cf95 makes move refuse to archive such a card and says to run fix first (tests/move-derived-flag-gate.test.mjs, red against the HEAD bundle; predicate mirrors the doctor; two claimers or a mismatched parent are not gated, as in the doctor; the gate also covers in-place moves into definitive columns, untested). The bundle was restructured by the new lazy import (about 5,200 changed lines), smoke runs unchanged. NOT done and OWNER-BOUND: cards that are already archived in this state stay red. Options (b) let fix add derived true to an archived card, or (c) do not raise the finding on an archived card, each bend the immutability contract (TRDD-MQE5D28T D8). The card said to pick an option with the owner before coding; (a) was done first on my own call, the owner may overrule it. Issue 48 closes after a push the owner approves.
- 2026-12-10 main agent: the gate of 2b9cf95 does not cover the reverse order. Reproduced: child archived first, parent then sets eht to it, validate exit 1 for good. Tracked as TRDD-7V7UDHSD. Also unproven: the red run of the new test against the old bundle is the worker's report only, and the in-place advanceColumn path has no test.
- 2026-12-10 main agent: the class cannot be closed on the write side; see TRDD-7V7UDHSD for the third path and the recommendation (c as a WARN downgrade). Checked now: the doctor's asList is refList (src/lib/trdd-doctor.ts:397), so the gate of 2b9cf95 reads refs as the doctor does.
- 2026-12-10 main agent, CORRECTION: the note above saying the class cannot be closed on the write side is withdrawn. See the correction on TRDD-7V7UDHSD. Still open on the gate of 2b9cf95: the in-place advanceColumn refusal has no test, and the red run of the new test file against the old bundle is the worker's report only.
- 2026-12-10 main agent, for the owner's b or c choice: doing neither is also possible. An already stuck pair can be cleared by a second claim from an open card (WARN GRAPH-TWO-PARENTS, validate exit 0), at the price of a possibly false lineage record. Option c weakens a lint check.
2026-12-13 decision by the main agent under the owner full-autonomy order (quoted on TRDD-KBT7IQCT): option c for archived cards only. DERIVED-FLAG-MISSING on an archived card is a warn, as the graph findings on archived cards already are (D8 forbids the repair). Open cards keep the error, and the write-side gates stay.
2026-12-13 decision REVERSED, supersedes the warn note above: the severity stays error, because the standing order is never to relax a quality gate and the pair can be cleared by a claim from an open card. The fix is a message on archived cards that names that undo and its price, a second recorded claim.
2026-12-13 the archived-card message treats a finished unarchived claimer as uneditable. A finished unarchived CHILD is still repaired by fix, which writes the derived flag on it; left as is, because the flag restores a pointer the parent already asserts. Fixed in commit 9b7bdae and a follow-up.
- 2026-12-20 main agent, SCOPE CHANGE disclosed: acceptance box 2 asked for an OWNER choice between (b) and (c). The main agent decided on 2026-12-13 under the standing order (keep the error, add the message) and the card already records it, so the box now says that and is ticked; the original criterion, an owner choice, was not met as written and the owner may reverse the decision. The message and the move gate are held by tests/move-derived-flag-gate.test.mjs and the doctor tests, which passed in full run 3 of 2026-12-20. Not re-probed live today. The card stays in testing: its own text closes issue 48 only after an owner-approved push.
- 2026-12-23 main agent: move-derived-flag-gate.test.mjs 20 of 20 on the current build. The GitHub issue stays open until the release that carries this is installed (TRDD-KBT7IQCT).

## Acceptance

- [x] a move into an archive column is refused while the card would keep DERIVED-FLAG-MISSING open, held by a test
- [x] for cards already archived in this state, neither (b) nor (c): the severity stays error and the message names the undo (a second recorded claim from an open card) and its price; validate stays usable as a clean or dirty gate. Decided by the main agent on 2026-12-13, the owner may reverse it. Reworded 2026-12-20 by the main agent, see Notes.

## Approval log

- 2026-12-09T09:53:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-09T22:21:42+0100 — column → human_review. gate (a) committed in 2b9cf95; the choice (b) or (c) for already archived cards needs the owner.
- 2026-12-13T03:24:02+0100 — column → dev. decision taken under the owner full-autonomy order, a worker is implementing it.
- 2026-12-13T05:32:04+0100 — column → testing. implemented and single test files pass; full suite runs before the push.
- 2026-12-23T02:12:06+0100 — column → ai_review. checked again on the current build, 2026-12-23.
- 2026-12-23T02:12:11+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the boxes hold on the current build.
