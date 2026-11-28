---
trdd-id: MHNCNW1W
title: plugin-setup-io.test.ts has no raw assertion of a masked home path, so a wrong mask passes unseen
column: todo
status: tasked
created: 2026-11-28T18:38:54+0100
updated: 2026-11-28T18:38:54+0100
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
approval-datetime: 2026-11-28T18:38:54+0100
---

# plugin-setup-io.test.ts has no raw assertion of a masked home path, so a wrong mask passes unseen

Found 2026-11-28 by the read-only review of the 5d tests (reports_dev/sonnet-worker/20261128_183028+0100-inc5d-tests-review.md). The seen() helper of hooks/tests/plugin-setup-world.ts masks the expected lines with the same mask the debug log applies, so an over-mask or a wrong mask would pass. Add one row to hooks/tests/plugin-setup-io.test.ts that asserts w.said raw, without seen(): one detail line with a path under the home folder (expected with ~/), and one path of another user that must not be masked. Parent TRDD-P0F9IGRW.

## Approval log

- 2026-11-28T18:38:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
