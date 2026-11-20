---
trdd-id: P2NBEZXD
title: scripts install-rules.sh is tracked without the executable bit
column: complete
status: archived
created: 2026-11-20T03:08:22+0100
updated: 2026-11-20T06:10:33+0100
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
approval-datetime: 2026-11-20T03:08:22+0100
implementation-commits: [b5c6abc]
---

# scripts install-rules.sh is tracked without the executable bit

## Issue
CPV 5.23.2 reports MAJOR "Shell script not executable: install-rules.sh (scripts/install-rules.sh)" (reports_dev/cpv-agent/gate12-scratch/r-after-release.txt (CPV 5.23.2, remote_validation.py plugin --strict, 2026-11-20; lines read by the main session), line 139). The file is tracked without the executable bit.
## Task
Set the executable bit in git (git update-index --chmod=+x) if the script is meant to be run directly, or state why it is only sourced and give CPV the reason; check what calls it first.
## Acceptance
- [x] scripts/install-rules.sh is tracked as 100755, or the reason it must not be is recorded, and a CPV --strict run no longer reports it.

## Approval log

- 2026-11-20T03:08:22+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T04:18:23+0100 — column → dev by main-agent@3-pillars-tasks-management. fix committed b5c6abc.
- 2026-11-20T04:18:24+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for one full CPV --strict run.
- 2026-11-20T06:10:33+0100 — COMPLETE by main-agent@3-pillars-tasks-management. CPV --strict on a9e83db reports no not-executable line.

## Notes

- 2026-11-20 ~04:20, main agent: b5c6abc sets 100755 (git ls-files -s: 100755 3ff1051). Every caller runs it through bash (hooks/hooks.json:11; tests/installer.test.mjs:357 spawnSync bash), so the bit is for consistency with the other run-as-program scripts. The box waits for one full CPV --strict run, planned after TRDD-VA8SPL2P.
2026-11-20 main agent: CPV 5.23.2 --strict on a clone of a9e83db with node_modules (reports/fast-worker/20261120_055701+0100-cpv-strict-0600.md; raw run.txt in reports_dev/fast-worker/cpv-strict-0600/): no line reports the script as not executable (one grep, 0 hits); git ls-files -s shows scripts/install-rules.sh as 100755.
