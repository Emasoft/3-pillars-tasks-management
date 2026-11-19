---
trdd-id: 3TNC3ENS
title: prrdgrep add and set accept a stamp pair that lint reports clean though it cannot be true
column: todo
status: tasked
created: 2026-11-19T13:29:09+0100
updated: 2026-11-19T13:29:09+0100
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
approval-datetime: 2026-11-19T13:29:09+0100
---

# prrdgrep add and set accept a stamp pair that lint reports clean though it cannot be true

## Issue
Found by the spike TRDD-J6NRZ9NE on 2026-11-19 (scratch PRRD, this repo build dist/prrdgrep.mjs, one run per case). `prrdgrep add silver "Gamma" --meta created:2025-01-01T00:00:00+0100 --meta updated:2019-01-01T00:00:00+0100` is accepted, and lint then prints "1 document(s), 3 record(s) — clean". `set <id> updated <a date earlier than created>` is accepted too. On a rule with no metadata block, `set S1.1 implemented false` writes `{implemented:false, updated:<now>}` and no created, so the rule has a change stamp and no creation stamp, and lint stays clean. lint checks only the format and calendar day of each stamp (metaViolations in src/lib/pillar/prrd-meta.ts).

## Task
Make add and set refuse a block whose updated is earlier than its created, and make lint report both that case and a block holding updated without created. Decide, and record here with the reason, what set writes on a rule with no block: created as well (the time of that write, which is not the time the rule was made), or no stamp at all.

## Acceptance
- [ ] add and set refuse a block whose updated is earlier than its created (both parsed with their offsets).
- [ ] lint reports a block whose updated is earlier than its created, and a block holding updated without created.
- [ ] set on a rule with no block follows the recorded decision, and lint is clean on what it writes.
- [ ] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T13:29:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
