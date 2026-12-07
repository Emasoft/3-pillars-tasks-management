---
trdd-id: EYZBNSKR
title: lint flags a card with no npt field and a card that bundles several tasks
column: backburner
status: tasked
created: 2026-12-07T09:35:58+0100
updated: 2026-12-07T09:36:22+0100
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
relevant-rules: [66, 81, 82, 83, 84]
---

# lint flags a card with no npt field and a card that bundles several tasks

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. No lint rule exists for either (src/lib/trdd-doctor.ts LINT_RULE_LITERALS :110). Golden rules 81 and 82. Open question for the USER: whether an explicit empty npt satisfies rule 82 and whether older cards are grandfathered.

## Approval log

- 2026-12-07T09:35:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
