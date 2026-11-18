---
trdd-id: GU5IJEI2
title: the tool help cites ai-maestro PRRD G12.1 as the rule that makes it mandatory
column: complete
status: archived
created: 2026-11-18T20:49:53+0100
updated: 2026-11-19T00:01:53+0100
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
approval-datetime: 2026-11-18T20:49:53+0100
---

# the tool help cites ai-maestro PRRD G12.1 as the rule that makes it mandatory

## Issue
Audit row I12. The help text of all three tools (`dist/trddgrep.mjs` 10619, `dist/prrdgrep.mjs` 6208, `dist/specgrep.mjs` the same) says the tools are MANDATORY under ai-maestro PRRD G12.1, a rule of another project.
## Task
Reword the help to stand alone, and change the source so the bundles carry the new text.
## Acceptance
- [x] No help text cites a rule of another project.

## Approval log

- 2026-11-18T20:49:53+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T00:01:53+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the help of the three tools cites no rule of another project; checked by diff, a dist grep and the pinned test.

## Result (2026-11-19)

Worker report `reports_dev/sonnet-worker/20261118_235503+0100-GU5IJEI2-CEZSHEZI.md` and its `-followup2.md`; src diff read whole by the main session. The help of trddgrep (`src/scripts/trddgrep.mjs`) and of prrdgrep and specgrep (`src/lib/pillar/cli.ts`) now says the tool is the supported way to read and write the files, and keeps "forbidden" for hand edits; no other project's rule is cited. A code comment citing G12.1 was reworded. `tests/prrd-init.test.mjs` pins the new banner and that the help names neither G12.1 nor ai-maestro. Checked: a grep of `dist/*.mjs` for `G12.1` prints nothing; typecheck exit 0; build exit 0 and byte-identical on a second build; prrd-init 35/35 run alone.
