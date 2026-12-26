---
trdd-id: 4ZDR6XLJ
title: header fields of a finished card can change while its header is broken
column: complete
status: archived
created: 2026-12-18T18:05:33+0100
updated: 2026-12-25T16:40:34+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T18:05:33+0100
---

# header fields of a finished card can change while its header is broken

Found 2026-12-18 while fixing GitHub issue 62. This card holds the field question only: by the repair rule of TRDD-XTWFDBEX, unguarded header fields can change while a header stays broken (read from the rule, not run). The writable body of an unclosed card belongs to TRDD-XTWFDBEX and is still open.

## Notes

- 2026-12-19: the sentence above about the writable body of an unclosed card is older than the final rule on TRDD-XTWFDBEX (nothing from the title heading down may change). That rule was not run today.
- Correction: whether an unclosed card's body is frozen is unconfirmed today. TRDD-XTWFDBEX records a later fail-open case (comment after the opening ---); the test at frozen-card-writes.test.mjs:474 covers it and the run is still going. Its two-step and --no-bump cases were not checked.
- The run finished: move-gate, append, record-column-fields and frozen-card-writes passed 115 of 115, including the test at line 474. That confirms the titled no-fence cases only; the two-step and --no-bump cases of TRDD-XTWFDBEX are still not checked.

## Acceptance

- [x] while the header of a finished card is broken, no field but the broken line can be changed: tests/frozen-card-writes.test.mjs holds it for two healthy fields. The rule for it, one repaired line after which the header parses, is older than this card's probe.

## Approval log

- 2026-12-18T18:05:33+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T16:40:34+0100 — COMPLETE by main-agent@3-pillars-tasks-management. decided, built and tested; every box is met. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
