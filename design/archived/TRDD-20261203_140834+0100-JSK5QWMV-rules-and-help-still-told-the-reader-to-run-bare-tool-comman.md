---
trdd-id: JSK5QWMV
title: rules and help still told the reader to run bare tool commands
column: complete
status: archived
created: 2026-12-03T14:08:34+0100
updated: 2026-12-03T14:08:56+0100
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
approval-datetime: 2026-12-03T14:08:34+0100
implementation-commits: [d18ffe2, 8847496]
---

# rules and help still told the reader to run bare tool commands

Found by the adversarial review of TRDD-L75NW63W. (a) rules-text was red at HEAD: rules/trdd-design-tasks.md:85 (trddgrep move <id> refused), three board commands in rules/universal-kanban.md, and three repair/archive commands in rules/references/trdd-design-tasks-full.md ran a bare tool name; fixed in d18ffe2, tests/rules-text.test.mjs 10/10. (b) Three help lines of src/scripts/trddgrep.mjs still showed a bare command (trddgrep --porcelain, see trddgrep next, trddgrep edit --expect-blank); fixed with ${run}, bundles rebuilt, self-naming-messages and positional-args 37/37.

## Approval log

- 2026-12-03T14:08:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T14:08:56+0100 — COMPLETE by main-agent@3-pillars-tasks-management. rules-text 10/10, self-naming-messages and positional-args 37/37, bundles rebuilt.

## Acceptance

- [x] No command in rules/ runs a bare tool name (tests/rules-text.test.mjs 10/10).
- [x] The three remaining help lines of trddgrep name the running launcher (self-naming-messages and positional-args 37/37).
- [x] Bundles rebuilt and check:bundles reports them up to date.
