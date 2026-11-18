---
trdd-id: 5NS1OBRD
title: A memory recall worded like the symptom ranked an unrelated page above the right one
column: backburner
status: tasked
created: 2026-11-18T12:48:05+0100
updated: 2026-11-18T13:10:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:48:05+0100
---

# A memory recall worded like the symptom ranked an unrelated page above the right one

## Issue

Seen by the main session on 2026-11-18, LOCAL memory folder of this project (3 pages). `memgrep recall "ripgrep says no matches but the file has the word" <folder>` printed the page about issues and TRDDs first and the page about the recursive grep second. The first page has nothing to do with the question; the second is the answer. A second query, "search found nothing in an ignored folder", put the right page first. With three pages the wrong order costs nothing; in a larger folder the right page could fall out of the first rows that an agent reads.

Not established: why the unrelated page scored higher (a guess, not measured: its description holds many phrases). The ranking belongs to the memory tools of another project.

## Task

1. Read what the recall ranks on (its help text and, if needed, its output modes) and say why the first page won.
2. If the cause is the wording of the description of the grep page, reword it through `memgrep` verbs so that a query about "no matches" finds it first; if the cause is in the tool, put it before the USER.

## Acceptance

- [ ] The cause of the order is stated with the evidence.
- [ ] Either the page ranks first for that query, or the USER has the finding.

## Approval log

- 2026-11-18T12:48:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Note (2026-11-18)

The page `recursive-grep-skips-gitignored-folders.md` named in this TRDD was split by the memory chore of the janitor on 2026-11-18: it now holds two atoms, ATOM-7M60-CYR7 and ATOM-VKLQ-LS7T (ids read by the main session in the page). After the split `memgrep validate` on the page prints NONE with exit 0 and `memgrep lint` prints 0 findings with exit 0. A recall test of this TRDD has to name the atoms as they are now.
