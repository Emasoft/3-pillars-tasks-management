---
trdd-id: IU6HDHQY
title: prrdgrep edit can change or delete a rule created stamp and leaves updated unchanged when the version moves
column: complete
status: archived
created: 2026-11-19T13:29:08+0100
updated: 2026-11-19T14:30:51+0100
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
approval-datetime: 2026-11-19T13:29:08+0100
implementation-commits: [f968365]
---

# prrdgrep edit can change or delete a rule created stamp and leaves updated unchanged when the version moves

## Issue
Found by the spike TRDD-J6NRZ9NE on 2026-11-19 (scratch PRRD, this repo build dist/prrdgrep.mjs, one run per case). `prrdgrep edit S1.3 --expect created:2026-11-19T13:20:36+0100 --replace created:2020-01-01T00:00:00+0100` exits 0 and rewrites the created stamp of the rule metadata block (TRDD-4JWNJQEE); edit can also delete either stamp, and lint stays clean. A text and version change from S1.1 to S1.2 leaves updated unchanged. `set` keeps created write-once and moves updated (src/lib/pillar/prrd-meta.ts, about lines 320-322; src/lib/pillar/cli.ts, about line 896), so only edit breaks the two properties. Cause, by the spike reading: runPillarEdit (src/lib/pillar/cli.ts, about line 1101) gives a PRRD only the highest-rule-number hook as deriveEdits, and the pre-write gate (src/lib/pillar/edit-guard.ts) checks the stamp format only, never the previous line against the next.

## Task
Make edit keep created fixed and move updated whenever a rule version rises, in the same locked write as the edit. Decide, and record here with the reason, whether updated is stamped by a deriveEdits hook (the pattern of the highest-rule-number record) or the edit is refused until the caller changes it.

## Acceptance
- [x] edit refuses a write that changes or removes created on a rule whose block already holds it, with a message that names the write-once rule.
- [x] edit refuses a write that removes updated from a block.
- [x] When edit raises a rule version, updated holds the time of that write afterwards.
- [x] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T13:29:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T14:30:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix landed in f968365; tests and full suite green.

## Decision

2026-11-19 — decision: updated is stamped by a deriveEdits hook (updatedStampEdits in src/lib/pillar/cli.ts), not by refusing the edit. Reason: the stamp then rides the same locked write as the edit, as the highest-rule-number record does (TRDD-1GCB15D1), so no caller can forget it and the time comes from the tool, not from the caller; a refusal would turn every version raise into a two-step edit with a clock value typed by hand. The stamp sits on the rule line the caller edits, and a derived edit may not target a line the caller targets, so LineEdit gained a fold flag: replaceAtLines applies a folded edit to the output of the caller edit, after the --expect check of the caller against the bytes on disk; insertLines refuses a folded edit. The stamp is written only when the rule number stays the same, the version rises, and both the old and the new block hold updated with the value the caller left unchanged; a rule with no block, or a block without updated, gets no stamp (TRDD-3TNC3ENS). created stays write-once and updated cannot be removed: the pre-write gate (src/lib/pillar/edit-guard.ts, stampViolations in src/lib/pillar/prrd-meta.ts) compares the previous rule line with the next one.
2026-11-19 — decision 2, after the full suite: edit also refuses to remove a whole block that holds created or updated. Reason: removing the block and then adding a new one would change created in two edits, so created stays write-once only if a stamped block cannot be removed; in this repository the USER golden rule G34.1 (each rule carries created and updated) confirms it. This narrows two defaults of TRDD-4JWNJQEE, recorded there too: its test that removed a stamped block at the same version now removes a block with no stamps, and removing a stamped block is refused; and its default D1, that edit never moves updated by itself, now holds only for an edit that does not raise the version. rules/references/prrd-design-rules-full.md says both.

## Result

2026-11-19 — done in f968365. Against the bundle of the commit before it, 4 tests fail: the three cases of this card in tests/prrd-add-edit.test.mjs (created changed or removed, updated removed, no stamp on a version raise), which meet box 4, and the refused removal of a stamped block in tests/prrd-meta-block.test.mjs. Four more tests pass on the old and the new code by design and guard against over-refusal. With f968365: prrd-add-edit 42/42, prrd-meta-block 124/124, full suite 712/712.
