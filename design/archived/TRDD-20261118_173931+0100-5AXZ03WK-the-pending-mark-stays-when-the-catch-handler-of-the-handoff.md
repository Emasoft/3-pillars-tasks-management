---
trdd-id: 5AXZ03WK
title: the pending mark stays when the catch handler of the handoffs hook cannot finish
column: complete
status: archived
created: 2026-11-18T17:39:31+0100
updated: 2026-12-26T08:06:56+0100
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
approval-datetime: 2026-11-18T17:39:31+0100
implementation-commits: [7ff973b6]
---

# the pending mark stays when the catch handler of the handoffs hook cannot finish

## Issue
In the handoffs mod (`hooks/handoffs/register.ts`, lines about 316-322 and 397-404 after increment 4 of TRDD-0AL0B4Z0), if the catch handler's own debug line throws, or the session id cannot be read in `passOnUnsaved`, the handler fails and the engine passes the compaction on by itself. The pending mark of the session's last save then stays, and the next compaction of that session can be written over the file of a compaction that did happen. The comments record this. Without a session id the handler cannot tell which mark to clear. Reported by the builder of increment 4 (issue 2 of its report); the main session read both places in the diff.
## Task
Decide whether this path can be closed, for example by clearing a mark that cannot be tied to a session, or by keeping the session id from an earlier dispatch. Then close it, or record on this TRDD why it stays open.
## Acceptance
- [x] Either a test shows that after a failed catch handler the next compaction of the session gets its own file, or this TRDD records why the path stays open and which comment of `register.ts` says so.

## Notes

- 2026-12-26: closed: the line of the catch handler is guarded, and with an unknown session a compaction that went through clears the pending mark of every session. The price can only be a second file, never an overwrite.

## Approval log

- 2026-11-18T17:39:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:06:56+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
