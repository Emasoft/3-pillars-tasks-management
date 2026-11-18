---
trdd-id: VDPASG9K
title: the uninstall-rules command describes a presence test that no script runs
column: complete
status: archived
created: 2026-11-18T20:49:50+0100
updated: 2026-11-19T00:12:05+0100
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
approval-datetime: 2026-11-18T20:49:50+0100
---

# the uninstall-rules command describes a presence test that no script runs

## Issue
Audit row I10. `commands/3p-uninstall-rules.md` line 17 says both plugins run a presence test reading `installed_plugins.json` and `settings.json`; by the audit grep no script under `scripts/` reads either, and commit 29a7301 removed the presence gate (TRDD-QOTJU5XU).
## Task
Describe what the uninstaller does today.
## Acceptance
- [x] The command text matches `scripts/uninstall-rules.mjs`.

## Approval log

- 2026-11-18T20:49:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T00:12:05+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the uninstall command describes what the script does; checked by diff against the script read whole.

## Result (2026-11-19)

Worker report `reports_dev/sonnet-worker/20261119_000738+0100-VDPASG9K-uninstall-text.md`; the command diff and `scripts/uninstall-rules.mjs` (98 lines) read whole by the main session, and the two strings the text quotes checked in `scripts/install-rules.mjs` (`PLUGIN` line 15, `SHIM_MARKER` line 149). `commands/3p-uninstall-rules.md` no longer describes a presence test or the janitor take-back. It now says where the uninstaller looks (the rules dir under `CLAUDE_CONFIG_DIR` or `~/.claude`; DATA dirs from `--data-dir`, `CLAUDE_PLUGIN_DATA`, the marked rules and `<config dir>/plugins/data/3-pillars-tasks-management-*`), that rules go before references, the backup of an edited or hash-less copy, the removal of marked `bin/` shims with no backup, the lines it prints and the exit-1 rule, and that it reads neither `installed_plugins.json` nor `settings.json`. That last claim rests on the code read and a literal-name grep of `scripts/`, `hooks/` and `bin/`; "whether or not the plugin is installed" is inferred from the absence of any gate, not a tested case. `tests/uninstall-rules.test.mjs` (it reads the command file at line 166) 13/13, run by the worker after its last edit. The worker broke three rules of its prompt (a `cd`, writes by redirect, scratch outside its folder); none touched a repository file. Not run: the full suite.
