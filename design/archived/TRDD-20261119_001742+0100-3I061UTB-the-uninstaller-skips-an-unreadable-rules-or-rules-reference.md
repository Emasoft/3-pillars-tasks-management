---
trdd-id: 3I061UTB
title: the uninstaller skips an unreadable rules or rules-reference folder or marked file with no line and exit 0
column: complete
status: archived
created: 2026-11-19T00:17:42+0100
updated: 2026-11-19T19:04:51+0100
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
implementation-commits: [4dfa53d]
---

# the uninstaller skips an unreadable rules or rules-reference folder or marked file with no line and exit 0

## Issue
Read by the main session 2026-11-19: `markedFiles` in `scripts/uninstall-rules.mjs` (lines 18-31) returns an empty list on any readdir error (`catch { return [] }`) and skips a file it cannot stat or read (`catch { continue }`). So an unreadable `rules/` or `rules-reference/` folder, or an unreadable marked file, prints nothing and does not set exit 1, and the run may say nothing was removed. Only `plugins/data` and the `bin/` folders report a listing error. This breaks the fail-fast rule; the command text committed in d7fedda says exit 1 covers a folder that could not be listed, which holds only for those two.
## Task
Report every listing or read error other than ENOENT as a line and count it in exit 1; test it; then narrow or keep the command text.
Also check the backup sentence of `commands/3p-uninstall-rules.md` ("is first saved as `<name>.bak-<timestamp>`"): `backupFile` in `scripts/install-rules.mjs` reuses an identical existing `<name>.bak*` and then writes no new file (read by the main session, 2026-11-19).
## Acceptance
- [x] An unreadable rules folder, reference folder or marked file prints a line and exits 1.

## Approval log

- 2026-11-19T00:17:42+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T18:49:40+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high
- 2026-11-19T18:49:44+0100 — column → plan by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high
- 2026-11-19T18:49:48+0100 — column → dispatch by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high
- 2026-11-19T18:49:54+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high
- 2026-11-19T18:55:36+0100 — column → testing by main-agent@3-pillars-tasks-management. 1 boxes met; single test files pass
- 2026-11-19T19:04:50+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main-agent review: diff and Results read, acceptance box met by 4dfa53d
- 2026-11-19T19:04:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. implemented in 4dfa53d; acceptance met.

## Results (2026-11-19)

Fix (fast-worker, haiku high): scripts/uninstall-rules.mjs markedFiles(dir, errs) now pushes 'could not list <dir> (<code>); marked files there were not looked for' and 'could not read <file> (<code>); it was not checked for the marker' for every readdir/stat/read error other than ENOENT; uninstall() adds errs to failed (exit 1) and to the output lines. ENOENT stays silent. WHY comment names TRDD-3I061UTB. The lines go to STDOUT like the existing plugins/data and bin/ lines (the dispatch said stderr; the existing style it named is stdout, so stdout was kept).
Tests: 2 added to tests/uninstall-rules.test.mjs (chmod 000 rules folder; chmod 000 marked prrd-design-rules.md; permissions restored in finally; skipped as root). Before the fix: node --test --test-name-pattern=unreadable tests/uninstall-rules.test.mjs -> both fail, actual 0 expected 1. After: node --test tests/uninstall-rules.test.mjs -> tests 15, pass 15, fail 0. Not verified: an unreadable rules-reference folder (same markedFiles path, no own test); run as root.
Command text commands/3p-uninstall-rules.md: exit-1 sentence rewritten to cover rules/, rules-reference/, plugins/data, bin/ listing errors and .md read errors (could not list / could not read lines); the 'skipped with no line' sentence removed, it no longer holds. Backup sentence: backupFile in scripts/install-rules.mjs (lines 111-134) returns an existing <name>.bak* holding identical bytes (deduped: true) and writes no new file, so the sentence now says that backup is reused and no new file is written.
Review follow-up: 3rd test added (chmod 000 <data>/rules-reference -> 'could not list .*rules-reference (EACCES)', exit 1, references kept). Fail-before against HEAD copy (THREEP_UNINSTALLER=reports_dev/fast-worker/uninstall-rules.orig.mjs node --test --test-name-pattern=unreadable tests/uninstall-rules.test.mjs): 3 fail, each actual 0 expected 1. After: node --test tests/uninstall-rules.test.mjs -> tests 16, pass 16, fail 0. The box now rests on a test for every folder it names. Backup sentence re-checked: scripts/install-rules.mjs:117 returns { path: p, deduped: true } for an existing <name>.bak* with equal bytes, before any write. OPEN for the main agent: the new lines go to stdout (like plugins/data and bin/), the dispatch said stderr; moving all four line kinds to stderr is a separate choice.
