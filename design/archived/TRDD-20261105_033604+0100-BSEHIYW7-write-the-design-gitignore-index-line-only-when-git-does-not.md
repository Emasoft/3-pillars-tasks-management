---
trdd-id: BSEHIYW7
title: write the design gitignore index line only when git does not already ignore the index
column: cancelled
status: archived
created: 2026-11-05T03:36:04+0100
updated: 2026-12-27T14:08:42+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:04+0100
---

# write the design gitignore index line only when git does not already ignore the index

Item 4 (staging list v4, 2026-11-04, feature). ensureProjectIndexIgnore (index-decision.ts; orch-read) always appends the line. Read TRDD-G8X0AJ8X first: "always write" may be deliberate. Raised by the janitor session.

## Approval log

- 2026-11-05T03:36:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T14:08:42+0100 — CANCELLED by main-agent@3-pillars-tasks-management. always writing the line is on purpose: the USER accepted on 2026-10-24 that trddgrep adds a design/.gitignore which is committed once and then protects every clone (design/specs/proposals, revision plan, U11); a private ignore rule would not protect a clone. README and tests/index-location-gaps.test.mjs hold it.
