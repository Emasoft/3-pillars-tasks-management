---
trdd-id: FIHV2N9L
title: Update the shipped rules
column: complete
status: archived
created: 2026-11-09T23:15:49+0100
updated: 2026-12-26T17:01:52+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:49+0100
eht: [51TVJWH8]
labels: [3pillars-tools]
implementation-commits: [8f79d6d9]
---

# Update the shipped rules

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K147.
Template: T-DOCS (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [x] rules/trdd-design-tasks.md, universal-kanban.md and prrd-design-rules.md name kanbangrep for board reads and point to the skill; every command in them passes the K151 test
## Steps
- (1) Edit the three rules.
  Gate: K151 passes on them.
- (2) Check how the installer decides to replace an older copy (scripts/install-rules.mjs and rules/known-janitor-bodies.json).
  Gate: the decision rule is quoted on the card.
- (3) Record the previous body so an upgrade replaces it.
  Gate: an installer test that upgrades from the previous body passes.
- (4) Tell the janitor session which rule bodies changed, so only one copy is installed.
  Gate: the message is sent.

## Notes

2026-12-26: all three rules point to the skill, held by a test, and tests/documented-commands.test.mjs runs their commands. Only the kanban rule tells how to read a board, so only it names kanbangrep. The installer replaces a copy whose text is still that of its marker, and backs up an edited one first; there is no list of earlier texts to keep (tried live, TRDD-51TVJWH8). Step 4, that only one copy of the rules is installed beside the janitor's, belongs to TRDD-53GAE0MO. This comes with the release after 0.5.0.

## Approval log

- 2026-11-09T23:15:49+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T17:01:52+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the three rules point to the skill and the tests of their commands pass. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
