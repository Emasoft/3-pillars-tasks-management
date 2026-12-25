---
trdd-id: 2HU2OOT9
title: the board view silently ignores --porcelain and prints colour codes into a file
column: complete
status: archived
created: 2026-12-09T09:52:58+0100
updated: 2026-12-25T04:16:11+0100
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
approval-datetime: 2026-12-09T09:52:58+0100
blocked-by: []
depends-on: [TRDD-KBT7IQCT]
---

# the board view silently ignores --porcelain and prints colour codes into a file

Tracks GitHub issue 57 (Emasoft/3-pillars-tasks-management), opened 2026-12-07 by the claude-code-mods main agent. Symptom as reported: trddgrep with no verb (the board) accepts --porcelain and prints the human view with ANSI colour codes into a file, exit 0, no TAB, nothing on stderr. Expected: one TAB-separated record per card (path, id, column, zone, title) as show and search print, or exit 2 with a message. Also: colour codes are written when stdout is not a terminal. Low impact. Not yet reproduced by the main agent. Acceptance: pick one of the two behaviours with the owner or by the help text, hold it with a single test file, and stop writing colour codes when stdout is not a terminal. Close issue 57 after a push that carries the fix.

## Notes

- 2026-12-09 main agent: not reproduced. The reporter's exact command (--porcelain --column todo, stdout to a file) prints TAB rows with no escape codes on the working branch and on the installed 0.2.4 copy; bare --porcelain on the board is frozen by tests/janitor-contracts.test.mjs since 4f5c7cc (2026-11-04, v0.2.2). Asked the reporter on issue 57 for trddgrep --version, the resolved path and the environment. No fix until that answer; if it names 0.2.2 or newer, reproduce again with their command line and variables.
- 2026-12-11 main agent: unchecked lead: the symptom of GitHub issue 57 may come from the ai-maestro copy that bare names run (TRDD-20HF9816).
2026-12-18 reproduced on a scratch corpus: the ai-maestro launcher copy ignores --porcelain on the board and writes colour codes into a file (exit 0); the plugin copy writes a TAB row. GitHub issue 57 told the reporter. Same root as TRDD-20HF9816.
2026-12-18 launcher defects filed as Emasoft/ai-maestro issue 192.
2026-12-18 correction: the released 0.2.4 plugin does write colour codes on a redirected plain board; fixed by commit 946520a, held by tests/trddgrep-no-color.test.mjs. Launcher symptom is on ai-maestro issue 191 (192 closed as its duplicate). Only closing issue 57 after the release remains.

## Acceptance

- [x] the board writes no colour codes into a file, and with --porcelain it prints one record with TAB fields for each TRDD; held by tests
- [x] issue 57 is answered and closed

## Evidence

- 2026-12-25, installed 0.3.0: the board of this project written into a file has no line with a colour code, and --porcelain gives 768 rows of five fields. tests/trddgrep-no-color.test.mjs and tests/janitor-contracts.test.mjs hold both.

## Approval log

- 2026-12-09T09:52:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T08:28:21+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
- 2026-12-25T04:15:37+0100 — column → backburner. TRDD-KBT7IQCT changed; blocked-by is now [].
- 2026-12-25T04:16:11+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the work was done and released in 0.3.0 while this TRDD stood in blocked. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
