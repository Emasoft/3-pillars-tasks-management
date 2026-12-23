---
trdd-id: AU86L20O
title: trddgrep accepts and writes only the header fields of the spec
column: complete
status: archived
created: 2026-12-23T03:38:12+0100
updated: 2026-12-23T07:24:38+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T03:38:12+0100
---

# trddgrep accepts and writes only the header fields of the spec

Implements design/specs/3p-trdd-fields-v1.md, clauses 3P-FLD-100 to 104, 200 to 208, 300 and 1000 to 1002. USER, 2026-12-23: the specs are NORMATIVE; and: add depends on, and blocked by as the subset of depends on that is not completed yet, and put the searched and indexed words and phrases into a field of their own.

## Acceptance

- [x] a write that adds a field outside the spec is refused and leaves the file byte-identical, and lint reports one on an open TRDD as an error; the list is read from one table that a test holds against the spec
- [x] depends-on takes TRDD-id, project-id:TRDD-id and project-id and refuses anything else; blocked-by is computed from it as the entries not completed yet, on every read and write, and cannot be written by hand
- [x] a TRDD stands in blocked exactly while its blocked-by is not empty; review-after and labels block nothing
- [x] trddgrep finds a TRDD by a whole key-phrase and never by a part of one; new and set write key-phrases in the form of 3P-FLD-300, and the index stores them
- [x] fix moves an old hand-written blocked-by into depends-on, removes the retired blocker fields, leaves every other name to the writer because it can hold facts, leaves the fields of section 11 of the spec alone, and touches no archived TRDD
- [x] help no longer offers gh:owner/repo#N as a blocker, and a write that changes the body of a TRDD reminds the agent to evaluate its dependencies again
- [x] derived-trdds is written by new and set, lists existing TRDDs only, and agrees with npt, eht and the parent-trdd of each; lint reports a disagreement and complete is refused while one of them is open

## Notes

- 2026-12-23 main agent: built in 3ca909df to 441e5bd0. All 1567 node tests passed before the last commit of the tool. Run on the 732 TRDDs of this project, the first rule for derived-trdds was wrong in 49 of them and was corrected before it was committed (3P-FLD-608).

## Approval log

- 2026-12-23T03:38:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:24:38+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; see the commits that name this TRDD.
