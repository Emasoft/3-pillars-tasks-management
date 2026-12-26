---
trdd-id: 5NB3TGXU
title: the guarantor spec declares its clauses in a form specgrep does not index
column: backburner
status: tasked
created: 2026-11-19T14:01:16+0100
updated: 2026-12-26T06:56:33+0100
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
approval-datetime: 2026-11-19T14:01:16+0100
npt: [1GHIKENX]
derived-trdds: [TRDD-1GHIKENX]
depends-on: [TRDD-1GHIKENX]
blocked-by: []
---

# the guarantor spec declares its clauses in a form specgrep does not index

## Issue
Found on 2026-11-19 with this repo build dist/specgrep.mjs. specgrep with --design-dir design prints: no spec records under design/specs; and specgrep 3P-GC-01 finds no record. specgrep takes a clause as declared only on a line that starts with its id in backticks (SPEC_DECLARATION_RE, src/lib/pillar/kinds.ts line 259). design/specs/3p-guarantor-contract-v1.md (TRDD-BKF4CA49) declares each clause in bold instead, for example line 66, which starts with **3P-GC-01 Mode resolution [T].** So the mandated tool cannot read any clause of that spec.

## Task
Rewrite each clause declaration of the spec into the form specgrep reads (the id in backticks at the start of the line, then the bold name), with no change to any clause text, so that specgrep lists every 3P-GC clause. The spec waits for USER approval (TRDD-BKF4CA49); this is a format change only, and the USER is told of it with the approval request.

## Acceptance
- [ ] specgrep lists every 3P-GC clause id of the spec, and specgrep lint reports no finding on it.
- [ ] The diff of the spec changes declaration lines only; no clause text changes.

## Approval log

- 2026-11-19T14:01:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-11-19 — waits on TRDD-1GHIKENX: specgrep edit needs a record id, and this spec has none indexed, so the format fix cannot be written through the mandated tool.
- 2026-12-26: counted: 51 clauses are declared in bold and none with the id in backticks. The wait on TRDD-1GHIKENX is over, since edit --path exists; the spec itself still waits for the USER (TRDD-BKF4CA49).
