---
trdd-id: 04XWD5CL
title: the GitHub rulesets of this repo follow two owner rulings and stay as they are
column: complete
status: archived
created: 2026-11-29T09:04:05+0100
updated: 2026-11-29T09:07:27+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T09:04:05+0100
---

# the GitHub rulesets of this repo follow two owner rulings and stay as they are

## Decision
The three rulesets on Emasoft/3-pillars-tasks-management stay unchanged (checked 2026-11-29 with gh api):
- baseline-history-protect: rules [deletion]; no non_fast_forward rule.
- baseline-pr-and-checks: rules [required_status_checks]; no pull_request rule.
- baseline-tag-protect: refs/tags/v*.*.*, rules [deletion, update].
- all three: admin bypass, mode always.

## Why
- No non_fast_forward: owner ruling of 2026-08-27, quoted by the janitor's ratified baseline: "history rewrite is allowed and must be allowed in all rulesets of all github repos. the janitor must ensure of that."
- Admin bypass on tags: same ruling; without it a permitted history rewrite strands release tags.
- No pull_request rule: owner ruling of 2026-08-13, recorded in the janitor's require_pull_request_for(slug): false on a solo repo the owner owns. See Emasoft/ai-maestro-janitor#283 (closed, fixed in 98a38760).
Source: answer of the ai-maestro-janitor session, 2026-11-29.

## Approval log

- 2026-11-29T09:04:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:07:27+0100 — COMPLETE by main-agent@3-pillars-tasks-management. decision recorded; no change needed.

## Acceptance

- [x] The three rulesets were read with gh api on 2026-11-29 and match the Decision section.
- [x] The 2026-08-27 ruling was read in the janitor's skills/janitor-branch-protection-setup/references/ratified-baseline.md (janitor 3.9.9, lines 161-163).
- [x] The no-pull_request-rule part is backed by Emasoft/ai-maestro-janitor#283 (closed, fixed in 98a38760).
