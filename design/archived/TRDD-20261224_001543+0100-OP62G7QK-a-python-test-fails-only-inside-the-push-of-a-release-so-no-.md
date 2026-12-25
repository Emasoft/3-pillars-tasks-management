---
trdd-id: OP62G7QK
title: a python test fails only inside the push of a release, so no release can be pushed
column: complete
status: archived
created: 2026-12-24T00:15:43+0100
updated: 2026-12-24T21:55:22+0100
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
approval-datetime: 2026-12-24T00:15:43+0100
parent-trdd: KBT7IQCT
derived: true
derived-kind: eht
---

# a python test fails only inside the push of a release, so no release can be pushed

## Problem

On 2026-12-24 the publish of 0.3.0 passed all its stages and was refused at the push. The pre-push hook runs the tests again, and there tests/test_publish_tag_at_head.py failed: publish.py names its remote for the hook in the variable CPV_PUBLISH_REMOTE, and the scratch repository of that test has no remote of that name. Nothing reached GitHub.

## Acceptance

- [x] the python tests pass with the variable set as the hook has it, and fail without the change
- [x] 0.3.0 is pushed

## Evidence

- 2026-12-24: the python tests without the Node suites, with CPV_PUBLISH_REMOTE=origin: 1 failed, 94 passed before the change; 95 passed after it, and 95 without the variable. In the refused push the Node suites had passed with it.
- 2026-12-24: 0.3.0 is pushed (commit aa819a69, tag v0.3.0).

## Approval log

- 2026-12-24T00:15:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:55:11+0100 — column → ai_review. The work was done before the release; the evidence was read again by the main agent.
- 2026-12-24T21:55:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
