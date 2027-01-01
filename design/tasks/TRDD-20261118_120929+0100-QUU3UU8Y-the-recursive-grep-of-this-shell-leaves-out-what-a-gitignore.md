---
trdd-id: QUU3UU8Y
title: The recursive grep of this shell leaves out what a gitignore file at or below the search root covers and says nothing
column: backburner
status: tasked
created: 2026-11-18T12:09:29+0100
updated: 2026-12-27T14:11:35+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:09:29+0100
---

# The recursive grep of this shell leaves out what a gitignore file at or below the search root covers and says nothing

## Issue

Seen by the main session on 2026-11-18. In the shell of the Bash tool on this machine `grep` is a shell function over ugrep 7.8.4 (`type grep` says "grep is a shell function", `grep --version` names ugrep). A recursive search `grep -rn -a -i 'compact' <folder>` over `tests_dev/compact-probe-plugin/.claude-plugin/types` returned 0 lines, while the same search on the one file `claude-code/index.d.ts` of that folder by its own path returned 94 lines. The folder holds a `.gitignore` with the one line `*`. So a recursive search leaves out what a `.gitignore` covers and prints nothing about it. A "no hit" from a recursive search over a tree that holds ignored files is therefore no proof of absence.

Open: which earlier recursive searches of this project ran over ignored trees (`reports_dev/`, `tests_dev/`, `docs_dev/`, `scripts_dev/`, a staged copy) and gave a zero that was then written down as a fact. The search behind box 4 of TRDD-4CMN5E0B ran over `hooks/`, which is tracked; whether it holds a nested `.gitignore` was not looked at.
THE MECHANISM, shown on 2026-11-18 after this TRDD was written; it narrows the words "skips gitignored folders" of the first title and of commit 2138d8d, which named a cause from one folder. The body of the function was printed (`whence -f grep`): it calls the ugrep bundled with Claude Code with `-G --ignore-files --hidden -I --encoding=UTF-8` and six `--exclude-dir` switches for version-control folders. Experiment in a scratch folder with one marker file per case, function grep against `/usr/bin/grep` (BSD grep 2.6.0): a plain folder 3 and 3 hit lines (a hidden file and a file under a hidden folder among them); a folder with its own `.gitignore` holding `*` 0 and 1; a hidden folder 1 and 1. In this repository: a search started INSIDE `tests_dev/` or `reports_dev/` finds the files (1 and 1, 5 and 5 lines), a search started at the repository ROOT finds 0 files under `reports_dev/` and `tests_dev/`, where 3 and 1 files hold the string by a search by path. So: an ignore file AT OR BELOW the folder the search starts in is applied; hidden files are searched; `-I` leaves out binary files (not tried here). Task 1 is answered so far: the plain binary is `/usr/bin/grep`; the switch of ugrep that turns the ignore files off was not looked up.
REDONE on 2026-11-18, the search behind box 4 of TRDD-4CMN5E0B: `hooks/` and `src/` hold no `.gitignore` file; a recursive search over `hooks/` with the function grep and with `/usr/bin/grep` gave the same 14 files for a broad pattern, so that search was not cut short; and the 12 code files of `hooks/` outside the tests, the handoffs and the converter folders, each searched by its own path with `/usr/bin/grep` for the process spellings (`$.process`, `child_process`, `spawn(`, `execFile`, `execSync`, `exec(`, `$.shell`, `$.git`, `Bun.spawn`, `Deno.Command`), gave 9 lines, all of them `.exec(` calls of regular expressions in `hooks/requirements-drafts/logic.ts`. The box stands. Done after the builder of TRDD-0AL0B4Z0 had begun to change `hooks/index.ts` and `hooks/switch-followers.ts`, which are among the 12.
TWO CONTROLS added on 2026-11-18 after commit 3f2d4c9, whose message already names the first. (1) Positive control of the root search: the same recursive search started at the repository root finds a string that sits in one tracked file (1 file, no error output), so the zero under `reports_dev/` and `tests_dev/` is the ignore file at work and not a search that found nothing anywhere. (2) "Below": a search started one level ABOVE the scratch folder that holds its own `.gitignore` gave 4 files and none under that folder, where `/usr/bin/grep` gave 5 with one under it; until this run the words "at or below" rested only on searches that started in the folder holding the ignore file. STILL NOT TRIED: the shell of a subagent (the function comes from a shell snapshot of the main session and names the binary of version 2.1.326), which matters because workers run most searches; the effect of `-I`.
WORDING of the redo for box 4 of TRDD-4CMN5E0B: the spelling list of the redo is narrower than the one of the first search (it has `$.git` and `$.shell` but no bare git or command-run spelling), so the box rests on the coverage check (the same 14 files by both greps, no `.gitignore` under `hooks/`) together with the first search, not on the 12-file search alone.

## Task

1. Find the switch that makes this grep search ignored files too, and the plain binary (`command grep`, `/usr/bin/grep`), each tried on the folder above.
2. Write the rule into the common rules for workers of this project (`docs_dev/worker-common-rules.md`): a search for absence names files by path or uses the switch, and says which.
3. Go through the "no hit" claims of the TRDDs of 2026-11-17 and 2026-11-18 that rest on a recursive search and redo those that ran over an ignored tree.

## Acceptance

- [x] The switch or the binary is named, with the two counts on the folder above.
- [x] The rule is in the common rules for workers.
- [ ] The earlier "no hit" claims over ignored trees are redone or listed as not affected.

## Notes

2026-12-27, box 1: on tests_dev/compact-probe-plugin/.claude-plugin/types the plain binary /usr/bin/grep -rn -a -i compact finds 101 lines and the grep of the shell 0. Box 2: rule 16 of docs/worker-common-rules.md. Box 3 is still to do: the claims of 2026-11-17 and 2026-11-18.

## Approval log

- 2026-11-18T12:09:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
