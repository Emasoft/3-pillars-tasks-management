---
trdd-id: LI7CFFUJ
title: no test covers one card listing the same child in both eht and npt for the derived-flag gates
column: complete
status: archived
created: 2026-12-10T18:33:31+0100
updated: 2026-12-26T09:17:42+0100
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
approval-datetime: 2026-12-10T18:33:31+0100
implementation-commits: [cc66ec1e]
---

# no test covers one card listing the same child in both eht and npt for the derived-flag gates

Found 2026-12-10 after TRDD-7V7UDHSD. Both gates and lintCorpus count claims per list entry, so a child listed in eht and npt of one card counts as two claimers and nothing refuses or reports. That is read from the code, not tested. Add a case to tests/move-derived-flag-gate.test.mjs and decide whether the count should be per claiming card.

## Acceptance

- [x] decided and pinned by tests/move-derived-flag-gate.test.mjs: a claim is counted per list entry, not per TRDD that claims

## Notes

- 2026-12-26: a child in both lists of one TRDD has no one kind that fix could write, so lint reports two claims and the gate lets it be archived.

## Approval log

- 2026-12-10T18:33:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:17:42+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
