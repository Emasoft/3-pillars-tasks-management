---
trdd-id: Q6SYYE86
title: CPV reports three example absolute paths in README, a command and sqlite-loader
column: complete
status: archived
created: 2026-11-20T03:08:25+0100
updated: 2026-11-20T06:10:41+0100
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
approval-datetime: 2026-11-20T03:08:25+0100
implementation-commits: [b5c6abc]
---

# CPV reports three example absolute paths in README, a command and sqlite-loader

## Issue
CPV 5.23.2 reports three MAJOR absolute-path findings (reports_dev/cpv-agent/gate12-scratch/r-after-release.txt (CPV 5.23.2, remote_validation.py plugin --strict, 2026-11-20; lines read by the main session), lines 172-187): the usr/local prefix at README.md:24 and commands/3p-uninstall-rules.md:14, and a Windows user-profile path for a user named Jane at src/lib/pillar/sqlite-loader.ts:28. They look like example paths in prose and a comment, not paths the plugin uses.
## Task
Read each line. Reword an example so it no longer looks like a hard-coded path (a placeholder such as <prefix>/bin), or, if the path is needed as written, use the narrowest CPV suppression with the reason at the line.
## Acceptance
- [x] None of the three lines is reported by a CPV --strict run, and each still says what it said.

## Approval log

- 2026-11-20T03:08:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T04:18:24+0100 — column → dev by main-agent@3-pillars-tasks-management. fix committed b5c6abc.
- 2026-11-20T04:18:24+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for one full CPV --strict run.
- 2026-11-20T06:10:41+0100 — COMPLETE by main-agent@3-pillars-tasks-management. CPV --strict on a9e83db reports none of the three lines.

## Notes

- 2026-11-20 ~04:20, main agent: b5c6abc. README.md:24 and commands/3p-uninstall-rules.md:14 now name the node candidate under the usr/local prefix, the exact candidate of scripts/find-node.sh (CPV allows paths under the usr/local prefix in docs; a bare usr/local prefix was flagged). sqlite-loader.ts:28-29 uses a <first> <last> placeholder and states the leak measured on summarizeLoadFailure (the segment before the space and everything after it leak). CPV 5.23.2 scan_file_for_absolute_paths: 0 findings on the three files, 1 each on the HEAD text. The box waits for one full CPV --strict run, planned after TRDD-VA8SPL2P.
2026-11-20 main agent: the same run (reports/fast-worker/20261120_055701+0100-cpv-strict-0600.md) reports absolute paths only in dist/trddgrep.mjs and src/scripts/{prrdgrep,specgrep,trddgrep}.mjs (81 lines); none in README.md, commands/3p-uninstall-rules.md, src/lib/pillar/sqlite-loader.ts or this card.
