---
trdd-id: 3I061UTB
title: the uninstaller skips an unreadable rules or rules-reference folder or marked file with no line and exit 0
column: todo
status: tasked
created: 2026-11-19T00:17:42+0100
updated: 2026-11-19T00:49:40+0100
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
approval-datetime: 2026-11-19T00:17:42+0100
---

# the uninstaller skips an unreadable rules or rules-reference folder or marked file with no line and exit 0

## Issue
Read by the main session 2026-11-19: `markedFiles` in `scripts/uninstall-rules.mjs` (lines 18-31) returns an empty list on any readdir error (`catch { return [] }`) and skips a file it cannot stat or read (`catch { continue }`). So an unreadable `rules/` or `rules-reference/` folder, or an unreadable marked file, prints nothing and does not set exit 1, and the run may say nothing was removed. Only `plugins/data` and the `bin/` folders report a listing error. This breaks the fail-fast rule; the command text committed in d7fedda says exit 1 covers a folder that could not be listed, which holds only for those two.
## Task
Report every listing or read error other than ENOENT as a line and count it in exit 1; test it; then narrow or keep the command text.
Also check the backup sentence of `commands/3p-uninstall-rules.md` ("is first saved as `<name>.bak-<timestamp>`"): `backupFile` in `scripts/install-rules.mjs` reuses an identical existing `<name>.bak*` and then writes no new file (read by the main session, 2026-11-19).
## Acceptance
- [ ] An unreadable rules folder, reference folder or marked file prints a line and exits 1.

## Approval log

- 2026-11-19T00:17:42+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
