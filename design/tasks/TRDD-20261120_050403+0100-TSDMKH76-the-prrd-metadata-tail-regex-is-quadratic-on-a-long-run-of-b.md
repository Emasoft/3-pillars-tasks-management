---
trdd-id: TSDMKH76
title: the PRRD metadata tail regex is quadratic on a long run of blanks
column: dev
status: tasked
created: 2026-11-20T05:04:03+0100
updated: 2026-11-20T05:20:37+0100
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
approval-datetime: 2026-11-20T05:04:03+0100
---

# the PRRD metadata tail regex is quadratic on a long run of blanks

## Issue

`PRRD_META_TAIL_RE` (src/lib/pillar/kinds.ts:327) runs in quadratic time on a line that holds a long run of blanks not followed by `{`. Measured on the real pattern (reports_dev/fast-worker/gnp3-c/20261120_044906+0100-report-v3.md, median of 3 runs): 1,000 blanks 1 ms, 10,000 blanks 159 ms, 100,000 blanks 15.6 s. The unanchored leading `[ \t]+` restarts at every blank of the run, and each restart scans to the end of the run. prrdgrep reads every declaration line with this pattern (src/lib/pillar/prrd-meta.ts), so one such line in a PRRD stalls every prrdgrep command that reads it.

## Task

Start the pattern with `(?<![ \t])`, so a match can begin only at the first blank of a run. It is argued to change no result (acceptance box 1 tests it): a match that begins inside a run also matches from the first blank of that run, because `[ \t]+` can take the extra blanks. Add a WHY comment at the line naming this card. CPV still reports REGEX_DOS on the fixed line (a false positive, tracked on its own card); do not rewrite the pattern to satisfy that heuristic.

## Acceptance

- [x] On every PRRD declaration line in this repository and on adversarial lines (several blank runs, a run before a malformed block, CRLF, tabs), the old and new patterns give the same match index, group 1 and `.replace` output.
- [x] A line of 100,000 blanks with no `{` is read in under 1 s (it took 15.6 s before).

## Approval log

- 2026-11-20T05:04:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T05:17:33+0100 — column → dev by main-agent@3-pillars-tasks-management. fix dispatched.
