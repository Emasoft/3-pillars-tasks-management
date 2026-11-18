---
trdd-id: QDXML127
title: The main session used a shell glob listing as an existence check and it listed the working folder
column: backburner
status: tasked
created: 2026-11-18T09:11:25+0100
updated: 2026-11-18T09:11:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T09:11:25+0100
---

# The main session used a shell glob listing as an existence check and it listed the working folder

## Issue

On 2026-11-18 the main session ran `ls` on two glob patterns to check that no output file of two card runs existed yet. Neither pattern matched, and the output was the listing of the working folder, which says nothing about the files. The shell rule of the USER's rule set names this exact trap and says to use `find`. No harm followed: both scripts carry their own guard file.

## Task

The main session checks existence with `find <dir> -maxdepth 1 -name '<pattern>'`. Whether a slip like this one (no effect, nothing left to change) needs a card at all is an open question to the USER on TRDD-2EE3BIQY; until it is answered, such a slip gets a card.

## Acceptance

- [ ] The USER's answer on slips is recorded on TRDD-2EE3BIQY, and this card is closed or cancelled by it.

## Approval log

- 2026-11-18T09:11:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
