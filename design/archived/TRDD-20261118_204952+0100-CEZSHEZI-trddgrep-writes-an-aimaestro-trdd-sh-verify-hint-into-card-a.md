---
trdd-id: CEZSHEZI
title: trddgrep writes an aimaestro-trdd.sh verify hint into card approval lines
column: complete
status: archived
created: 2026-11-18T20:49:52+0100
updated: 2026-11-19T00:01:54+0100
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
approval-datetime: 2026-11-18T20:49:52+0100
---

# trddgrep writes an aimaestro-trdd.sh verify hint into card approval lines

## Issue
Audit row I11. `dist/trddgrep.mjs` 6165 and 6293 write an approval-log or verdict line that tells readers to run `aimaestro-trdd.sh verify <id>`, an ai-maestro script not shipped here, when a caller passes an approval or verdict token. The audit classified it by its text, not by whether a caller can reach it without ai-maestro.
## Task
Find the source of the two lines, decide whether the token branches have any caller left in this plugin, and drop them or reword the hint.
## Acceptance
- [x] No bundle writes the name of an ai-maestro script into a card.

## Approval log

- 2026-11-18T20:49:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T00:01:54+0100 — COMPLETE by main-agent@3-pillars-tasks-management. no bundle writes an ai-maestro script name into a card; the lint wording left is TRDD-XMSRU7BZ.

## Result (2026-11-19)

Same worker reports as TRDD-GU5IJEI2. No caller in `src`, `tests`, `hooks`, `scripts` or `bin` passed an approval or verdict token (grep for `approvalToken` and `verdictToken` now prints nothing, main session), so the token options of `promoteTrdd` and `advanceColumn` (`src/lib/trdd-store.ts`) and the two hints naming `aimaestro-trdd.sh verify` were removed; a stale `verdict-token:` is still removed on any move. The `APPROVAL-NO-TOKEN` lint message lost its `aimaestro-trdd.sh approve` clause; it still names the ai-maestro server and MANAGER, which is TRDD-XMSRU7BZ. The `trddgrep.mjs` header comment no longer names `aimaestro-trdd.sh`. Checked: grep of `dist/*.mjs` for `aimaestro-trdd` prints nothing; typecheck, build; run alone: move-gate 23/23, positional-args 30/30, write-verbs-parse-error 106/106, no-aimaestro-writes 4/4, bundle-no-aimaestro-stack 1/1. Not run: the full suite.
