---
trdd-id: 4CWMPU9T
title: two comments still describe the removed ai-maestro modules and the old typecheck baseline
column: complete
status: archived
created: 2026-11-18T21:02:56+0100
updated: 2026-11-19T21:45:34+0100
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
approval-datetime: 2026-11-18T21:02:56+0100
implementation-commits: [f1b9cb8]
---

# two comments still describe the removed ai-maestro modules and the old typecheck baseline

## Issue
After TRDD-FIZ2IRFV (2026-11-18): `scripts/typecheck.mjs` lines 4-5 still speak of 27 pre-existing type errors, and the baseline is now empty; `tests/bundle-no-aimaestro-stack.test.mjs` line 33 still names `argon2.ts`, a file now deleted (by the FIZ2IRFV worker report).
## Task
Reword both comments to the tree as it is.
## Acceptance
- [x] Neither comment names a removed file or the old error count.

## Approval log

- 2026-11-18T21:02:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:45:33+0100 — column → dev by main-agent@3-pillars-tasks-management. comment fix f1b9cb8, facts checked by the main agent
- 2026-11-19T21:45:33+0100 — column → testing by main-agent@3-pillars-tasks-management. comment fix f1b9cb8, facts checked by the main agent
- 2026-11-19T21:45:34+0100 — column → ai_review by main-agent@3-pillars-tasks-management. comment fix f1b9cb8, facts checked by the main agent
- 2026-11-19T21:45:34+0100 — COMPLETE by main-agent@3-pillars-tasks-management. comment fix f1b9cb8, facts checked by the main agent.

## Result (2026-11-19)

f1b9cb8: scripts/typecheck.mjs lines 2-3 now say a baseline entry may track a known error and, while tests/typecheck-baseline.txt is empty (0 bytes), any type error fails; tests/bundle-no-aimaestro-stack.test.mjs 36-38 say the argon2 wrapper module was removed and the /lib/${m}.ts suffix check (line 77) guards its return. Both facts checked by the main session against the code. The header of that test file names lib/trdd-verb-decision.ts and session-secret.ts in past tense as history, which is true, so it stays. Worker report reports_dev/fast-worker/4cwm/20261119_215200+0100-report-r3.md.
