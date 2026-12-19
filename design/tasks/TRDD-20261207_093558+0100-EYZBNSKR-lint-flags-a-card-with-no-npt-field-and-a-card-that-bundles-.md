---
trdd-id: EYZBNSKR
title: lint flags a card with no npt field and a card that bundles several tasks
column: blocked
status: tasked
created: 2026-12-07T09:35:58+0100
updated: 2026-12-19T10:20:35+0100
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
approval-datetime: 2026-12-07T09:35:58+0100
npt: []
relevant-rules: [81, 82, 83, 84]
blocked-by: [decision:rule-82-reading]
pre-block-column: backburner
blocker-probe: grep -c '^- USER ruling:' design/tasks/TRDD-20261207_093558+0100-EYZBNSKR-lint-flags-a-card-with-no-npt-field-and-a-card-that-bundles-.md
blocker-holds-if: not-match:^[1-9]
---

# lint flags a card with no npt field and a card that bundles several tasks

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. No lint rule exists for either (src/lib/trdd-doctor.ts LINT_RULE_LITERALS :110). Golden rules 81 and 82. Open question for the USER: whether an explicit empty npt satisfies rule 82 and whether older cards are grandfathered.

## Notes

- 2026-12-07 main agent: to clear GRAPH-TWO-PARENTS, NUXOGD66 and 8W8NR7S3 now name ST0OLEZ4 and BKF4CA49 in blocked-by instead of npt (e736ee6). That takes a side in the rule-82 reading parked here: lint forbids two cards listing the same npt, so a shared prerequisite cannot be in npt for both. Revert if the owner reads rule 82 as prerequisites live in npt.
- Correction: for ST0OLEZ4 the second claim came from IOD5AQG0 eht, so removing it from that audit parent would have kept NUXOGD66's npt; that option was not weighed. Net lint count did not change (two GRAPH-TWO-PARENTS out, two BLOCKED-WITHOUT-PROBE in).
- 2026-12-19 read whole: the question is how golden rules 81 and 82 read for an explicit empty npt and for older cards. Those are USER-only rules, so a reading that decides what lint flags would legislate in their place; the main agent does not decide it. Still the USER's.

## Approval log

- 2026-12-07T09:35:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T09:44:56+0100 — column → blocked. waits for the USER reading of rule 82 for existing cards.
