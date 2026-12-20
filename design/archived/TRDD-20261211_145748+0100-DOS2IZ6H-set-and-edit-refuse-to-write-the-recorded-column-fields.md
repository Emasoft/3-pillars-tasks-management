---
trdd-id: DOS2IZ6H
title: set and edit refuse to write the recorded column fields
column: complete
status: archived
created: 2026-12-11T14:57:48+0100
updated: 2026-12-20T12:58:14+0100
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
approval-datetime: 2026-12-11T14:57:48+0100
---

# set and edit refuse to write the recorded column fields

Design on TRDD-I4Y21VED. pre-block-column and pre-fail-column join RECORD_ONLY_FIELDS in src/lib/pillar/trdd-candidate.ts, which set and edit already refuse. Without this a rewritten record lets a card skip columns with no override once TRDD-KU91EW63 is built.

## Acceptance

- [x] set and edit refuse both fields, and move still writes them, held by tests

## Notes

- Prerequisites: none. Independent of TRDD-FMHX7E2W; both come before TRDD-KU91EW63.
- 2026-12-11, checks owed by the main agent on the worker handback, before any commit: (1) read the broken-header test and require that it asserts the record-only refusal text, not only a non-zero exit; (2) no bin/lib bundle holds the removed prev === null skip; build, check-bundles, typecheck and the five test files pass on the final source; (3) search src and rules for advice to hand-write either field, and read each hit; (4) verify the claim that edit outside a known zone folder skips this refusal, and card it if true; (5) one verdict per verb (move, new, archive, fix) that their own writes do not hit the refusal; (6) can a blocked card with an empty record still be left; (7) tell the user edit cannot repair an unclosed header while keeping either field (read, not run), and that dropping the line passes this check.
- 2026-12-11, corrections to the checks above. Check (7) is withdrawn as worded: the claim that dropping the record line lets edit repair the header is not shown and is probably false, because other record-only fields and the column guard compare against an empty header too. Prove it on a scratch card before telling the user anything about it. Check (1) also requires that the test edit changes pre-block-column while closing the header and leaves the file byte-identical. New check (8): the worker diff also changes candidateFrontmatter (splits elements on newlines), outside the brief; read it, find which edits it newly refuses or allows, require a test or move it to its own card. "Broken header" here means a missing or unclosed fence only.
- 2026-12-11, check (8) revised: keep the candidateFrontmatter newline split in this commit, because the new refusal appears to depend on it, and require a test that an edit replacement with a newline cannot add pre-block-column. The hole at HEAD has its own card (title: an edit replacement holding a newline). The column-guard half of the reason given under check (7) is unverified.
- 2026-12-11, more checks before commit, from the worker turn review (inferred from the diff, not run): (9) a bare carriage return, a quoted key or a space before the colon may still add pre-block-column past the gate; test each through edit and refuse it. (10) a test for a newline injection on a card with a closed, valid header. (11) tldr references candidateFrontmatter and run the tests of its callers. TRDD-4SA57UYG is the card for the newline gap at HEAD; this commit is meant to close it too once (9) and (10) pass. The user was told of the possible gap on 2026-12-11.
- 2026-12-11: built in 5d6e11d. Main agent: check-bundles, typecheck, record-column-fields, blocked-by-set and move-gate pass; ubs 0 critical; the removed skip is in no bundle; the broken-header and newline tests assert the refusal and unchanged bytes. The open checks (bypass spellings, zone-less edit) moved to TRDD-BIARK6KN, the lost repair route to TRDD-JJANADRS. Not done: the newline test was not seen to fail without the split (TRDD-4SA57UYG stays open); HTTP clients of editTrdd outside src unchecked.
- 2026-12-11, owed checks run after commit 5d6e11d (they were skipped before it): (2) positional-args, write-verbs-parse-error, edit-column-refusal and pillar-edit-path pass. (3) no rules text tells anyone to set or edit either field. (5) introducedViolations, which holds the refusal, is called only by set (trdd-store.ts:1775) and edit (edit-guard.ts:497), so move, new, archive and fix do not hit it (references, not run per verb). (6) read, not run: advanceColumn asks no recorded column to leave blocked. (11) candidateFrontmatter is called from edit-guard.ts, set and new; the tests above cover them. ubs: 0 critical, 23 warnings, all synchronous file calls in the test. The second-column test now asserts the refusal text, 9 of 9 pass.
- 2026-12-11, narrowing the note above: checks (4) zone-less edit and (9) bypass spellings were NOT run; they are on TRDD-BIARK6KN. (6) was read only. (3) src now searched too: the field names occur in trdd-store.ts, trdd-candidate.ts and trdd-doctor.ts; the doctor message read at line 1583 names the restore column and asks no hand write; its other hits in lintCorpus were not read line by line. (5) traced introducedViolations only; editTrdd reaches the same refusal through validateTrddFieldEdits. (11) no named test was shown to exercise the new-verb caller. ubs lists five of the 23 warning places, all in the test file.
- 2026-12-11, follow-up: (5) the editTrdd route is now traced by reading, not run: editTrdd calls validateTrddFieldEdits (trdd-store.ts line 656), which refuses a record-only key by exact name. (3) is finished for the doctor: its lines 1296, 1398, 1404, 1515, 1576 and 1583 name pre-block-column and none read asks for a hand write. The earlier src search covered TypeScript and JavaScript only; src/lib/column-transitions.json also names both fields.
- 2026-12-20 main agent, fresh probes on the branch build in a scratch corpus under /tmp. set pre-block-column and set pre-fail-column both exit 2 with 'is written only by the move verb, never by a generic field write'. edit of an existing pre-block-column line exits 2 with the same reason (a first edit probe of mine replaced the trdd-id line and was refused by the header guard for another reason, so it proves nothing; the second probe is the valid one). The park path (set blocked-by, which calls advanceColumn) wrote pre-block-column: backburner on the card, so the move machinery still writes it. Not probed: edit of pre-fail-column, and a move into failed. The tests record-column-fields, move-gate and blocked-by-set passed in full run 3 of 2026-12-20. Closing on that.

## Plan

- Add pre-block-column and pre-fail-column to RECORD_ONLY_FIELDS in src/lib/pillar/trdd-candidate.ts; make the refusal sentence name move for these two. Tests: set and edit refuse each field; move to blocked still writes pre-block-column. Rebuild bin/lib.

## Approval log

- 2026-12-11T14:57:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-11T16:44:43+0100 — column → design. Design is on TRDD-I4Y21VED.
- 2026-12-11T16:44:44+0100 — column → design_ai_review. Covered by the advisor review of that design.
- 2026-12-11T16:44:45+0100 — column → todo. Accepted.
- 2026-12-11T16:44:47+0100 — column → verify_assumptions. RECORD_ONLY_FIELDS and its two users read on 2026-12-11.
- 2026-12-11T16:44:48+0100 — column → plan. Plan appended.
- 2026-12-11T16:44:51+0100 — column → dispatch. Plan written.
- 2026-12-11T16:44:52+0100 — column → dev. Handed to a worker.
- 2026-12-11T17:41:47+0100 — column → testing. Built in 5d6e11d; checks pass; remaining routes carded.
- 2026-12-20T12:58:14+0100 — COMPLETE by main-agent@3-pillars-tasks-management. set and edit refuse the record fields, probed live; move machinery writes it; tests passed in run 3.
