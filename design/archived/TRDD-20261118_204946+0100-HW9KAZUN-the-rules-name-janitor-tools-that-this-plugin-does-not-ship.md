---
trdd-id: HW9KAZUN
title: the rules name janitor tools that this plugin does not ship
column: complete
status: archived
created: 2026-11-18T20:49:46+0100
updated: 2026-11-18T23:47:12+0100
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
approval-datetime: 2026-11-18T20:49:46+0100
---

# the rules name janitor tools that this plugin does not ship

## Issue
Audit rows I8 and I9. `rules/trdd-design-tasks.md` line 96 tells agents to run `sanitize-reports`, a janitor tool; lines 136 and 144 and `rules/references/trdd-design-tasks-full.md` (227, 239, 251, 1023) say the drift checks are implemented today by the janitor `scripts/detectors/trdd-drift.py`. Neither ships in this plugin.
## Task
Reword each so the rule stands alone: name the behaviour, and say no checker ships here, or point to the plugin own tool where one exists.
## Acceptance
- [x] No shipped rule tells an agent to run a janitor tool.

## Approval log

- 2026-11-18T20:49:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T23:47:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the two rule files name no janitor tool to run and describe the shipped behaviour; checked by diff, a src read and four test files.

## Result (2026-11-18)

Worker reports `reports_dev/sonnet-worker/20261118_210642+0100-HW9KAZUN-janitor-tools.md` and `reports_dev/fast-worker/20261118_234400+0100-HW9KAZUN-unblock-wording.md`; the final `git diff` of both rule files read whole by the main session. `rules/trdd-design-tasks.md` and `rules/references/trdd-design-tasks-full.md` no longer tell an agent to run `sanitize-reports` or the janitor `trdd-drift.py`; the old janitor migration hook is described as history. The fields keep their meaning: reports are redacted before commit (no redaction command ships here); `review-after:` parks a card from drift checks until a date; `unblock-when:` names the conditions under which a blocked card is restored. Each place says what the plugin does today, checked by the main session in `src`: trddgrep uses a future `review-after:` as a park form (`src/lib/trdd-vocabulary.ts` 449-450, `src/lib/trdd-doctor.ts` 1303, `src/lib/trdd-store.ts` 1417); it reads `unblock-when:` only at `src/lib/trdd-doctor.ts` 1926, taking the `trdd:` predicates as card references; no tool restores a blocked card. Run alone after all workers stopped: rules-text 8/8, installer 26/26, data-bin-shim 19/19, uninstall-rules 13/13 (they check the rule files structurally, not the wording).
