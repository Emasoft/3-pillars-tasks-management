---
trdd-id: IYUI457P
title: four CPV false positives block the strict run of this plugin
column: complete
status: archived
created: 2026-11-20T04:40:18+0100
updated: 2026-12-25T19:28:43+0100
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
approval-datetime: 2026-11-20T04:40:18+0100
---

# four CPV false positives block the strict run of this plugin

## Issue

CPV 5.23.2 (the latest release) reports four false positives on this plugin that no change here can clear without hiding a check or rewriting correct code; the draft issues with their CPV source lines are in reports_dev/main-agent/cpv-issues/20261120_043144+0100-three-cpv-skillaudit-false-positives.md (gitignored).

1. The audit-consent sentinel cannot apply to an extensionless script: _is_in_line_comment decides comment syntax from the file extension only.
2. ENV_RECON, MAJOR, on process.argv in scripts/find-node.sh:32.
3. CMD_INJECTION, CRITICAL, on `&& bash <tracked repo script>` (worked around in 30e7901).
4. The system-path rule reads `../lib/` as `/lib/`: 81 MINOR on src/scripts/*.mjs imports and on JSDoc kept in dist/trddgrep.mjs.

Items 2 and 4 block the --strict run that TRDD-P3A58658 needs.

## Task

With the USER's word, file the four issues on Emasoft/claude-plugins-validation and have the CPV agent fix them and release CPV, as for D1 on TRDD-P3A58658; then re-run CPV --strict on this plugin.

## Acceptance

- [x] The USER has said whether the four issues are filed and fixed.
- [x] A CPV release no longer reports items 2 and 4 on this plugin.

## Approval log

- 2026-11-20T04:40:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T04:43:00+0100 — column → approval by main-agent@3-pillars-tasks-management. waits on the USER's answer on filing and fixing the four CPV issues.
- 2026-12-25T19:28:43+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the findings are gone. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Notes

2026-11-20 main agent: blocks TRDD-VA8SPL2P and the --strict run of TRDD-P3A58658. The USER was asked on 2026-11-20 whether the CPV agent files the four issues, fixes them and releases CPV; no answer yet.
2026-11-20 note by the worker that wrote the line above: 'The USER was asked ... no answer yet' is the main agent's statement in its brief; the worker did not check it.
2026-11-20 main agent: confirmed, the question was put to the USER in the main session's message of ~04:35; no answer yet.
2026-11-20 main agent: a fifth CPV false positive is on TRDD-FUPWC09X; the open question to the USER covers it too.
2026-11-20 main agent: the run on a9e83db (reports/fast-worker/20261120_055701+0100-cpv-strict-0600.md) still reports item 2 (ENV_RECON, scripts/find-node.sh:33) and 81 absolute-path lines in dist/trddgrep.mjs and src/scripts/*.mjs. TRDD-VA8SPL2P is now blocked on this card.

## Evidence

- 2026-12-25: the strict validator (CPV 5.32.1) reported 0 critical, 0 major, 0 minor and 0 nit on the tree of release 0.4.0; issues 294 and 295 of the validator are closed.
