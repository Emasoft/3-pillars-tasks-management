---
trdd-id: NYWPNV9P
title: A set of the updated field prints the value passed while the file gets the time of the write
column: complete
status: archived
created: 2026-11-18T14:00:39+0100
updated: 2026-12-27T14:08:27+0100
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
approval-datetime: 2026-11-18T14:00:39+0100
---

# A set of the updated field prints the value passed while the file gets the time of the write

## Issue

Seen by the main session on 2026-11-18 in the log of its spec 88 (`reports_dev/cheap-worker/cards-update88.out`, blocks 3 to 7, read by the main session). Five calls `trddgrep set <id> updated 2026-11-18T13:50:00+0100` each exited 0 and each printed `<id>  updated: 2026-11-18T13:50:00+0100`. Read in the five files afterwards, the field holds `2026-11-18T13:48:09+0100` or `2026-11-18T13:48:10+0100`, the time of the write. For one of them (TRDD-LC4TOGGQ) no later block of the spec wrote to the file. So the tool's own line states a value the file does not hold.

Not established: whether the bump that every write makes runs after the set and writes over it, or whether a value in the future (13:50:00 was about two minutes ahead) is replaced on purpose; whether a value in the past is kept. The tool that ran is the copy on PATH (the ai-maestro install); the source of this repository was not read for this.

For a caller it means: a set of `updated` is good for bumping the field after an edit that does not bump it (that is what the spec needed), and not for writing a chosen time.

## Task

1. Read how `set` treats the field `updated` in `src/` of this repository and reproduce with a past and a future value on a scratch corpus.
2. Either the line the tool prints states what was written, or a set of `updated` to a value the tool will not keep is refused with a reason.

## Acceptance

- [x] After a set of `updated`, the printed value and the value in the file are the same, or the call is refused.

## Notes

2026-12-27, tried on the working copy: set updated to a past time prints that time and the file holds it; a future time is refused with exit 2 and the file is unchanged. Held by tests/frozen-card-writes.test.mjs, which passed whole on the release candidate. The same fault as TRDD-LE34YA5F.

## Approval log

- 2026-11-18T14:00:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T14:08:27+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the printed value and the value in the file are the same, or the call is refused; tried and held by a test. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
