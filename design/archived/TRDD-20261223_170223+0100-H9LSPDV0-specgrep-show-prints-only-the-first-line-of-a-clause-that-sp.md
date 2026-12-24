---
trdd-id: H9LSPDV0
title: specgrep show prints only the first line of a clause that spans several lines
column: complete
status: archived
created: 2026-12-23T17:02:23+0100
updated: 2026-12-24T21:56:09+0100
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
approval-datetime: 2026-12-23T17:02:23+0100
---

# specgrep show prints only the first line of a clause that spans several lines

## Problem

Seen on 2026-12-23. `specgrep --design-dir <ai-maestro>/design show 3P-ZON-05` prints one line, which ends in the middle of the sentence: "only `complete | completed | cancelled | superseded". The clause goes on for 18 more lines (483 to 501 of 3-pillars-spec.md 4.0.0). The help promises one record. A reader who trusts the output misses most of the rule, and nothing says that text was left out.

## Acceptance

- [x] show prints the whole clause, up to the next clause, heading, --- divider or end of the file
- [x] prrdgrep show does the same for a rule of several lines, or is shown to do it already
- [x] a test that failed before holds each

## Decision

- A record carries the lines that continue it (`more` in src/lib/pillar/store.ts); show prints them, and the search of TRDD-3RM68BZO reads them. One function, `recordSpanEnd`, says where a record ends, for the show, the search, the `lines` of the JSON form and the refusal of promote and demote.
- A line that begins with the citation of a clause because the paragraph wrapped there does not end the clause. A clause starts with its id and a bold name, or, without a bold name, after an empty line. Counted on 98 spec files: inside the 446 clauses with a bold name, 7 lines begin with an id that has none. 6 stand after an empty line and read as clauses of their own, 1 is a wrapped citation, and the rule tells them apart.
- The JSON form is unchanged: specgrep has none, and in that of prrdgrep `text` is by contract the first line and `lines` says how many the rule has. The converter mod relies on it.

## Evidence

- 2026-12-23: tests/pillar-record-lines.test.mjs, 5 tests: all fail on the build of 0.3.0 and pass on the new one. On 13 real corpora, every seventh record (99, of which 57 have more than one line): every line shown stands in the file at its place, and none is left out before the next clause, rule, heading or divider.
- 2026-12-24, installed 0.3.0, a scratch spec and a scratch PRRD: show prints a clause of three lines whole and stops before the next one; a rule with a second line is printed whole. The full suite with its tests passed twice in the publish run of 0.3.0, and the push went through.

## Approval log

- 2026-12-23T17:02:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:55:59+0100 — column → ai_review. The work was done before the release; the evidence was read again by the main agent.
- 2026-12-24T21:56:09+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
