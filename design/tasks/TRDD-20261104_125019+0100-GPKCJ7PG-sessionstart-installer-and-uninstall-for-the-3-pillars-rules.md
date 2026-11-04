---
trdd-id: GPKCJ7PG
title: SessionStart installer and uninstall for the 3-pillars rules
column: dev
status: tasked
created: 2026-11-04T12:50:19+0100
updated: 2026-11-04T13:06:58+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T12:50:19+0100
parent-trdd: 53GAE0MO
---

# SessionStart installer and uninstall for the 3-pillars rules

## Approval log

- 2026-11-04T12:50:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Acceptance

- [x] R1 rules/*.md to ~/.claude/rules/, rules/references/*.md to <CLAUDE_PLUGIN_DATA>/rules-reference/, references before rules; {{3P_DATA_DIR}} substituted (~/ form under HOME) before hashing and comparing
- [x] R2 marker line at byte 0, no BOM: <!-- 3-pillars-tasks-management:installed-rule version=<v> sha256=<body hash> -->; never the janitor marker string
- [x] R3 the three contested rules written only when no user-scope ai-maestro-janitor entry exists or every one is >= 3.9.0 (numeric semver); deferral note in additionalContext only
- [x] R4 janitor-stamped copy whose BODY sha256 is in rules/known-janitor-bodies.json retaken without backup; other janitor copies and edited own copies backed up (<name>.bak-<ts>, wx, deduped by bytes); unmarked foreign files refused
- [x] R5 D7 list empty: governance-trdd-kanban.md, trdd-read-whole-card.md, governance-trdd-kanban-full.md never written
- [x] R6 harness agents skipped with the janitor signal (AIMAESTRO_AGENT/THIS_IS_AIMAESTRO truthy, or AMP_AGENT_ID/AID_AUTH set)
- [x] R7 byte-compare rewrite with the no-ping-pong rule; second run writes nothing; one normalize function for path comparisons
- [x] R8 lock in DATA tried once, temp file + rename, one JSON object on stdout, exit 0, systemMessage only when something was written, backed up or refused; DATA unset writes nothing
- [x] R9 bash launcher finds Node >= 18 and prints the JSON even when none is found; hooks.json SessionStart entry after ensure-deps with timeout
- [x] R10 uninstall removes only marked files, backs up edited ones and reads the backup back byte-identical before removing; command says run it BEFORE /plugin uninstall
- [x] R11 tests/installer.test.mjs and tests/uninstall-rules.test.mjs (temp HOME/DATA, spawn timeouts), every assertion seen failing once; .deps/ in .gitignore
