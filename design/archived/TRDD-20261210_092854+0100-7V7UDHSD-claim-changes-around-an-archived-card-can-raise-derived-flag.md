---
trdd-id: 7V7UDHSD
title: claim changes around an archived card can raise DERIVED-FLAG-MISSING and archiving the claimer removes the undo
column: complete
status: archived
created: 2026-12-10T09:28:54+0100
updated: 2026-12-23T02:12:01+0100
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
approval-datetime: 2026-12-10T09:28:54+0100
---

# claim changes around an archived card can raise DERIVED-FLAG-MISSING and archiving the claimer removes the undo

Found by a harness review and reproduced 2026-12-10 on a scratch corpus under /tmp: child B with parent-trdd A is moved to cancelled, then set A eht [B] succeeds, and validate exits 1 with DERIVED-FLAG-MISSING on the archived B, which cannot be edited itself, although removing the claim clears the error while A is open. The gate of commit 2b9cf95 (TRDD-Y033P6CY, issue 48) covers only the other order, claim first and archive second. Chosen fix (2026-12-10): refuse to archive a card while its eht or npt holds the only claim on an archived card that lacks derived true and names it as parent-trdd. This keeps the error undoable only while the card being archived still holds that sole claim (see the limit under Notes). It does not stop the error from appearing: claim after archive, and dropping one of two claims, still raise it while a claimer is open. Cost: a true lineage entry must be deleted before such a parent can be archived. Hold it with a single test file.

## Notes

- 2026-12-10 main agent: a third path reproduced on a scratch corpus under /tmp. Child X claimed in eht by P1 and P2, parent-trdd P1, is archived (allowed, validate shows only WARN GRAPH-TWO-PARENTS). Then set P2 eht [] succeeds and validate exits 1 with DERIVED-FLAG-MISSING on the archived X. Dropping that claim is the correct repair of two parents, so it must not be gated. A write-side gate therefore narrows the hole but cannot close it. Also: new cannot cause this (a fresh id is not named by any archived child's parent-trdd), so drop new from the scope. A gate on set and edit would also forbid recording a true lineage fact on the parent.
- 2026-12-10 main agent, OWNER decision needed. Recommended: option (c) of issue 48 as a downgrade, report DERIVED-FLAG-MISSING as WARN on an archived card. validate then exits 0 (without --strict), the fact stays visible, no archived card is written, and all three paths are covered with no new gate. It relaxes one lint severity, so it is not done without the owner. Option (b), fix writes derived true into the archived card, changes frozen history.
- 2026-12-10 main agent, CORRECTION of the two notes above (the permanence claim and the recommendation are WITHDRAWN). Tested on scratch corpora under /tmp. Claim after archive: set A eht [] makes validate exit 0 again. Two claimers, one dropped: adding the claim back returns to WARN GRAPH-TWO-PARENTS and exit 0, even with the other claimer archived. So the error is reversible while the card needed for the undo is open. It becomes permanent when that card is archived: claim after archive, then move A cancelled succeeds, and set A eht is refused. No lint downgrade is needed for new cases. Write-side plan, tightening only: (1) refuse to archive a card whose eht or npt is the sole claim on an archived card that lacks derived true and names it as parent-trdd, and say to remove the claim first; (2) refuse dropping a claim when the one claim left belongs to an already archived parent in that state, because the card that could undo it may be archived next. Neither is built or tested. Pairs that are already both archived stay red; for those only options b or c of issue 48 remain.
- 2026-12-10 main agent, after a harness review: check 2 of the plan above (refuse dropping a claim) is dropped, it would block removing a wrong claim. The last sentence above is wrong too: a pair that is already both archived can be cleared without options b or c, by a second claim from an open card (validate then shows only WARN GRAPH-TWO-PARENTS), at the price of a possibly false lineage record.
- 2026-12-10 main agent, limit of the chosen check: it protects only a card that still holds the sole claim. In the dropped-claim path the card that dropped its claim may then be archived freely, so with the other parent already archived the only way left is a possibly false claim from a third card. Decided too: the derived-flag call in advanceColumn stays, with a test; it is not removed.
- 2026-12-10 main agent: built and committed in c7f1eb8 (tests/move-derived-flag-gate.test.mjs, 14 pass; red against the previous bundle on the new archive case, per the worker). A finished parent at complete can still drop the claim and then publish (checked on a scratch corpus). Follow-up, not done: the older message in derivedFlagGateRefusal still says the finding could never be repaired afterwards, which overstates it. Untested: one card listing the same child in both eht and npt.
- 2026-12-23 main agent: move-derived-flag-gate.test.mjs 20 of 20 on the current build.

## Acceptance

- [x] archiving a card whose claim is the only one on an archived card without derived true that names it as parent is refused and nothing moves; with the claim removed it archives; a test holds both

## Approval log

- 2026-12-10T09:28:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-10T17:01:14+0100 — column → human_review. owner must choose how an archived card with DERIVED-FLAG-MISSING is treated; recommendation is a WARN downgrade.
- 2026-12-10T17:08:57+0100 — column → todo. no owner decision needed, the undo works while the claimer is open and a write-side check can keep it that way.
- 2026-12-10T17:15:52+0100 — column → dev. worker dispatched for the sole-claimer archive check.
- 2026-12-10T18:27:48+0100 — column → testing. committed in c7f1eb8, waiting for the owner-approved push.
- 2026-12-23T02:11:56+0100 — column → ai_review. checked again on the current build, 2026-12-23.
- 2026-12-23T02:12:01+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the boxes hold on the current build.
