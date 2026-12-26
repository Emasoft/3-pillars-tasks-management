---
trdd-id: ERDX17AL
title: trddgrep edit accepts --path and ignores it
column: complete
status: archived
created: 2026-11-05T03:36:19+0100
updated: 2026-12-26T09:14:05+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:19+0100
implementation-commits: [cc66ec1e]
---

# trddgrep edit accepts --path and ignores it

Body: it resolves the --design-dir or cwd corpus, so a same-id card in another corpus could be edited, guarded only by --expect (measured 2026-11-04: exit 1, "no TRDD record ... under <cwd>/design").

## Acceptance

- [x] every verb but fix refuses --path, names itself and writes nothing, held by tests/positional-args.test.mjs

## Notes

- 2026-12-26: --path names the target of fix alone; the others dropped it and worked on the folder they found.

## Approval log

- 2026-11-05T03:36:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:14:05+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
