---
trdd-id: 90E6EL3J
title: Support archiving a tracked TRDD without staging the move
column: complete
status: archived
created: 2026-12-01T10:39:41+0100
updated: 2026-12-03T07:49:16+0100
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
approval-datetime: 2026-12-01T10:39:41+0100
relevant-rules: [2.1]
implementation-commits: [639d6d2, ea97f04, 9890924, 88d3da0, 016487f, 370bd7b, 0af67d9, 5a9e8fc]
---

# Support archiving a tracked TRDD without staging the move

## Task
GitHub issue #44: https://github.com/Emasoft/3-pillars-tasks-management/issues/44
Add an opt-in archive mode that changes the card and its location without staging either path. Workers can then perform the guarded filesystem transition and hand staging to the main agent. Preserve portability under PRRD G2.1 and keep the default behavior unchanged.

## Acceptance
- [x] The explicit opt-in works for both archive entry points and is refused where it does not apply. The default still stages a tracked archive as before.
- [x] Existing approval, checklist, lifecycle and path guards remain in force. A refused transition does not modify the source or destination. Filesystem failures follow the existing recovery contract without overwriting an unrelated destination.
- [x] Focused scratch-repository checks show that pre-existing staged entries and the index bytes remain unchanged on opted-in success and failure. Compare the saved card and paths on success, and check the default staging behavior separately.
- [x] Document how the responsible caller reviews and stages the named old and new paths after verification.

## Approval log

- 2026-12-01T10:39:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T07:49:16+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Verification

- 2026-12-02 — Seven focused cases passed on the scratch bundle: both no-stage routes archive the card without changing the final index bytes or staged entries, both refuse an open checklist without modifying the card, both still stage by default, and an in-place completion refuses the opt-in. The reference documents named staging. Source and coverage commits: 639d6d2, ea97f04, 9890924, 88d3da0, 016487f.
- Helper-only probes verified rollback after a source-unlink denial and refusal without replacement for existing regular and dangling-link destinations. Wider guard and recovery coverage and shipped bundle parity are not claimed.
- 2026-12-02 — Saved TAP on the pinned scratch bundle reports nine tests passed. The two added cases refuse a hard-linked source through both no-stage routes and preserve both copies, the empty archive directory, the final index bytes, and the staged entries. Regression commit: 370bd7b. This does not close the wider guard and recovery criterion.
- 2026-12-02 — Four focused cases passed on the pinned scratch bundle: both no-stage routes refused unresolved blockers and duplicate IDs, preserving the source, final index bytes and staged entries. The duplicate-ID cases preserved an existing archive; they did not exercise a link-time collision or rollback. Fixture commit: 0af67d9.
2026-12-03: box 2 covered by tests/archive-index.test.mjs (21/21 pass on the shipped bundles): refusal of an explicit invalid approver and of a no-derivable-approver corpus through both routes; rollback when the source cannot be removed (original retained, archive empty, final index bytes and staged entries unchanged); preservation of a dangling destination link. Commit 5a9e8fc. Bundle parity checked (npm run check:bundles).
