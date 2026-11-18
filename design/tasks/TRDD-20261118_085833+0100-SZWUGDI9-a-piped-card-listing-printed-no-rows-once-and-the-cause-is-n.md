---
trdd-id: SZWUGDI9
title: A piped card listing printed no rows once and the cause is not known
column: backburner
status: tasked
created: 2026-11-18T08:58:33+0100
updated: 2026-11-18T08:58:33+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:58:33+0100
---

# A piped card listing printed no rows once and the cause is not known

## Issue

On 2026-11-18 the main session ran the card listing (`trddgrep --porcelain`) through a pipe and got no rows. It then read 266 card files with a shell loop instead, which breaks the tool-only rule for cards. The session first blamed the defect of TRDD-8WYTUN2F (piped output truncated) on the strength of that card's title. That attribution is withdrawn: it was never tested.

Retest by the main session, same day: `trddgrep --design-dir <root>/design --porcelain --limit 0 2>/dev/null | grep -ac ''` prints 302; with stdout and stderr in separate files the listing has 302 rows, stderr has 0 lines, exit 0. So a pipe does not empty the listing now, and the cause of the one empty result is unknown. The exact command of the empty run is in the session transcript of that day, not on this card.

## Task

Find the command of the empty run in the session transcript, run it again as it was, and name the cause: a mistake in the command (a filter after the pipe, a missing `--design-dir`, a wrong working directory), or a defect of the tool. If it is a defect that TRDD-8WYTUN2F already covers, say so there with this evidence; that card is in `human_review`, so a recurrence would be a regression.

## Acceptance

- [ ] The cause is named with the command that shows it, or the card says what was run and that the empty result did not come back.

## Approval log

- 2026-11-18T08:58:33+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
