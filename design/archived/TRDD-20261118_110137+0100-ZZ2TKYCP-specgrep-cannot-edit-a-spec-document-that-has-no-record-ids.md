---
trdd-id: ZZ2TKYCP
title: specgrep cannot edit a spec document that has no record ids
column: superseded
status: archived
created: 2026-11-18T11:01:37+0100
updated: 2026-11-19T20:13:13+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:01:37+0100
superseded-by: [1GHIKENX]
---

# specgrep cannot edit a spec document that has no record ids

## Issue

Reported on 2026-11-18 by the main agent of the llm-externalizer session, in a message to this session; not reproduced by this session. Its facts, as written: in the llm-externalizer worktree `builds_dev/dev-after-14.3.0`, `specgrep --design-dir design lint` reports 11 documents and 0 records; `specgrep show local-inference-governor-design` says there is no spec record. `specgrep edit <id> [--at-line N] --expect X --replace Y` needs a record id, so a spec document without records cannot be addressed at all, while the governance rule forbids every other write tool on a spec. A stale spec therefore cannot be corrected by the allowed route. Their case: their TRDD-ZTO9K8EK removes a CPU floor that decision D6 of that spec still describes; they record the correction on their TRDD and leave the spec unchanged. They are not blocked.

## Task

1. Reproduce with a spec document that has no record ids (a temporary corpus).
2. Decide the route: a document-level form of the edit (their proposal: `specgrep edit --doc <name> --at-line N --expect X --replace Y`, with the same guard that the expected text must match), or a ruling written into the rule on what an agent does with a spec that has no records. The same question for `prrdgrep` if a PRRD without rule ids behaves the same.
3. Answer the llm-externalizer session with the id of this TRDD and the outcome.

## Acceptance

- [ ] A spec document without record ids can be corrected by an allowed route, shown by a test, or the rule states the fallback.

## Approval log

- 2026-11-18T11:01:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T20:13:13+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. duplicate of TRDD-1GHIKENX, which has the sharper acceptance and is the npt of TRDD-5NB3TGXU; extra items carried there.
