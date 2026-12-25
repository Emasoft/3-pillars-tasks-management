---
trdd-id: NG8SIGQ6
title: a TRDD whose header lost its opening line is read as one without a header, and its author can be rewritten
column: complete
status: archived
created: 2026-12-23T23:49:39+0100
updated: 2026-12-24T21:55:44+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
key-phrases: [header-guard]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T23:49:39+0100
---

# a TRDD whose header lost its opening line is read as one without a header, and its author can be rewritten

## Problem

Found on 2026-12-23 while the review checked TRDD-WY9140OP. A merge or a hand edit can take away the `---` that opens the header, or leave another line in its place (four dashes, two, an indented one). Since TRDD-BIARK6KN the reader refuses a header without its closing line, with a stray one, or with something above it. Without the opening line it still sees a TRDD that has no header at all:

- the write guards have nothing to protect then, and `edit` accepts a new author. When a person puts the line back, that author counts.
- lint reports every field as missing and promises five repairs, and `fix` refuses them all.

The first line of a healthy TRDD could not be taken away with `edit`. Four replacements reached a guard, on an open and on a finished one, and all were refused; two more were stopped before, one as an empty argument and one as stale. Before the change the rule on `column:` refused them by chance, and on a TRDD without a column the check of the mandatory fields; now a rule of its own does. The author of a damaged one could be rewritten in version 0.2.4 too: tried on 2026-12-24.

## Task

The reader refuses such a TRDD like the other damages, names the line, and says how it is repaired.

## Acceptance

- [x] nine shapes of a wrong or lost opening line are tried: lint names the damage, no write verb changes a field, and the message says what to do
- [x] a TRDD that never had a header is still read as before, and fix still builds one for it
- [x] on the real TRDDs of this machine the change names no healthy one as damaged
- [x] the kanban page shows such a TRDD as damaged too
- [x] README and lint say the same

## Evidence

- 2026-12-24: tests/header-opening-line.test.mjs, 10 tests: eight damaged forms, a healthy TRDD, and one that never had a header (also with a rule or a sentence on top). Of the first 9 of them 7 fail on the build that was to become 0.3.0. The kanban page test holds a damaged one too. 250 tests of the files on headers, locks, scope and the page pass.
- 2026-12-24: on 5137 real TRDDs of this machine the reader names one as damaged, the same one as before the change, and the page's short read agrees with the whole read on all of them.
- 2026-12-24: released in 0.3.0. The full suite with its tests passed twice in the publish run of 0.3.0, and the push went through.

## Approval log

- 2026-12-23T23:49:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:55:34+0100 — column → ai_review. The work was done before the release; the evidence was read again by the main agent.
- 2026-12-24T21:55:44+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
