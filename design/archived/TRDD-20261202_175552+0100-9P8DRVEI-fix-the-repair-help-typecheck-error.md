---
trdd-id: 9P8DRVEI
title: Fix the repair help typecheck error
column: complete
status: archived
created: 2026-12-02T17:55:52+0100
updated: 2026-12-03T07:27:45+0100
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
approval-datetime: 2026-12-02T17:55:52+0100
relevant-rules: [2.1]
implementation-commits: [b5b1fb6]
---

# Fix the repair help typecheck error

## Task
GitHub issue #45: https://github.com/Emasoft/3-pillars-tasks-management/issues/45
The project typecheck rejects the repair-help formatter argument because the usage map lookup can be undefined in its type. The same diagnostic occurs on the baseline and with the save-result patch. Keep the existing help text in one string shared by both help paths. Preserve the repair command and all option behavior. PRRD G2.1 applies.

## Acceptance checklist
- [x] The project typecheck passes with no new diagnostics.
- [x] Top-level help and fix --help still print the same repair usage, with no change to the command behavior.

## Approval log

- 2026-12-02T17:55:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T07:27:45+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Notes

2026-12-03: evidence gathered for #45; issue stays open. Compiler: committed fix b5b1fb6 removes src/scripts/trddgrep.mjs(2490,54) TS2345; baseline typecheck exits 1, candidate exits 0 with an empty diagnostic log. Help parity: baseline and candidate help outputs are identical. Repair behavior, synthetic AAAA1111 card under an isolated scratch design root, on the pinned scratch bundles 2611293d7e2641fcb34b5c1dfec625c1c688fbf5 (baseline) and 73379c124ccc6067b6923ba516fe53c0ab9974ec (candidate): both dry runs exit 0, print WOULD REPAIR 1 and preserve the initial SHA256 7c4b3295fb92a9f91e6cfc6308df3aa7f024daa19ac4220c56ffdad6caac1f07; both applies exit 0, print REPAIRED 1, lint 1 -> 0, final SHA256 2b1dca654262bf60e6940a08f95a9639cd4720a04f6a5803dd5bda05aa47dda6; stdout and card bytes identical; the receipt states only the missing status field was repaired (inferred as tasked from design/tasks/). Strict UBS failed on this card in the 2026-12-02 session scan; not re-measured since. No release parity claim. Acceptance boxes stay unchecked.
2026-12-03: both boxes verified on this branch. `npm run typecheck` prints "0 baseline errors remain" (exit 0); `bin/trddgrep.mjs fix --help` prints the FIX_USAGE line and top-level help prints the same text, exit 0. Fix landed in b5b1fb6.
