---
trdd-id: 2L3VCD51
title: A filter of tool output hid lines of a file that a worker read with tldr
column: complete
status: archived
created: 2026-11-18T11:14:32+0100
updated: 2026-12-27T17:04:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:14:32+0100
---

# A filter of tool output hid lines of a file that a worker read with tldr

## Issue

Reported by the builder of TRDD-0AL0B4Z0 on 2026-11-18, not reproduced by the main session. A scratch file of 80 lines read with `tldr body` came back to the worker with two notes in place of lines ("[... 18 more lines like these]" and "[... 51 more lines like these]"). The worker did not cut the output; a filter between the tool and the worker did. The owner's rule of 2026-11-16 forbids cutting what is read, and a worker cannot keep that rule when lines are hidden from it without a cut of its own. Which filter did it is not known (a mod that removes repeated lines from tool output is the first suspect).

## Task

1. Reproduce: read a file with many alike lines with `tldr body` in a worker and in the main session, and compare with the file.
2. Find which mod or setting collapses the lines, and whether it can be switched off for a read that must be whole.
3. Until then every worker brief says: when a read shows such a note, read the hidden range again in smaller ranges or search the file for the exact string.

## Acceptance

- [x] The filter is named (the trimmer of the mod tokensaver 0.5.1, `src/core/trim.ts`; seen again on 2026-12-27) and the way to get a whole read is written into rule 6 of `docs/worker-common-rules.md`.

## Approval log

- 2026-11-18T11:14:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:04:54+0100 — COMPLETE by main-agent@3-pillars-tasks-management. a sentence in the rules for workers, no design needed. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
