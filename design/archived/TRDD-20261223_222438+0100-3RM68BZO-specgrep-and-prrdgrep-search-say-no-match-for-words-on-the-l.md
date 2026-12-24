---
trdd-id: 3RM68BZO
title: specgrep and prrdgrep search say no match for words on the later lines of a clause or rule
column: complete
status: archived
created: 2026-12-23T22:24:38+0100
updated: 2026-12-24T21:56:26+0100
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
approval-datetime: 2026-12-23T22:24:38+0100
---

# specgrep and prrdgrep search say no match for words on the later lines of a clause or rule

## Problem

Seen on 2026-12-23. `specgrep --design-dir <ai-maestro>/design "terminal freeze"` prints "no spec record matches" and exits 1, though the words stand in clause 3P-ZON-05. The search reads only the first line of a record. Counted on 98 spec files of this machine: 265 of 446 clauses go on after their first line. A reader takes "no match" as proof that no rule speaks of it.

Same cause as TRDD-H9LSPDV0 (show prints only the first line): a record holds its declaration line and nothing of what follows.

## Acceptance

- [x] a word on a later line of a clause or a rule finds it, in the text and the porcelain form
- [x] a word of the next clause, or below a heading, does not
- [x] a test that failed before holds each

## Evidence

- 2026-12-23: tests/pillar-record-lines.test.mjs, two of its tests: fail on the build of 0.3.0, pass on the new one. On the ai-maestro specs "terminal freeze" now finds 3P-ZON-05, and nothing else.
- 2026-12-24, installed 0.3.0, the same scratch files: a word on the second line of a clause and of a rule finds each, also with --porcelain, and a word below a heading finds nothing. The full suite with its tests passed twice in the publish run of 0.3.0, and the push went through.

## Approval log

- 2026-12-23T22:24:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:56:17+0100 — column → ai_review. The work was done before the release; the evidence was read again by the main agent.
- 2026-12-24T21:56:26+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
