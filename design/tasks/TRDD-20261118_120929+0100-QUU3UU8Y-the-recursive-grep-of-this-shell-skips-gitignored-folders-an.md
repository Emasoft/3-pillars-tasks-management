---
trdd-id: QUU3UU8Y
title: The recursive grep of this shell skips gitignored folders and returns no hit without a word
column: backburner
status: tasked
created: 2026-11-18T12:09:29+0100
updated: 2026-11-18T12:09:29+0100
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

# The recursive grep of this shell skips gitignored folders and returns no hit without a word

## Issue

Seen by the main session on 2026-11-18. In the shell of the Bash tool on this machine `grep` is a shell function over ugrep 7.8.4 (`type grep` says "grep is a shell function", `grep --version` names ugrep). A recursive search `grep -rn -a -i 'compact' <folder>` over `tests_dev/compact-probe-plugin/.claude-plugin/types` returned 0 lines, while the same search on the one file `claude-code/index.d.ts` of that folder by its own path returned 94 lines. The folder holds a `.gitignore` with the one line `*`. So a recursive search leaves out what a `.gitignore` covers and prints nothing about it. A "no hit" from a recursive search over a tree that holds ignored files is therefore no proof of absence.

Open: which earlier recursive searches of this project ran over ignored trees (`reports_dev/`, `tests_dev/`, `docs_dev/`, `scripts_dev/`, a staged copy) and gave a zero that was then written down as a fact. The search behind box 4 of TRDD-4CMN5E0B ran over `hooks/`, which is tracked; whether it holds a nested `.gitignore` was not looked at.

## Task

1. Find the switch that makes this grep search ignored files too, and the plain binary (`command grep`, `/usr/bin/grep`), each tried on the folder above.
2. Write the rule into the common rules for workers of this project (`docs_dev/worker-common-rules.md`): a search for absence names files by path or uses the switch, and says which.
3. Go through the "no hit" claims of the TRDDs of 2026-11-17 and 2026-11-18 that rest on a recursive search and redo those that ran over an ignored tree.

## Acceptance

- [ ] The switch or the binary is named, with the two counts on the folder above.
- [ ] The rule is in the common rules for workers.
- [ ] The earlier "no hit" claims over ignored trees are redone or listed as not affected.

## Approval log

- 2026-11-18T12:09:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
