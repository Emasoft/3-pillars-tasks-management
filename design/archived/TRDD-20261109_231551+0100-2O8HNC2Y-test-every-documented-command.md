---
trdd-id: 2O8HNC2Y
title: Test every documented command
column: complete
status: archived
created: 2026-11-09T23:15:51+0100
updated: 2026-12-25T19:19:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:51+0100
labels: [3pillars-tools]
---

# Test every documented command

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K151.
Template: T-INFRA (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [x] a test extracts each fenced command from the skill and the shipped rules, runs it with a fake HOME against a fixture corpus, and checks the stated exit code

## Evidence

- 2026-12-25: tests/documented-commands.test.mjs runs every whole command of the code blocks and of the table of the skill, and checks the options of the commands named in sentences, for the README, the skill, the usage guide and every shipped rule.

## Approval log

- 2026-11-09T23:15:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:19:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and tested. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
