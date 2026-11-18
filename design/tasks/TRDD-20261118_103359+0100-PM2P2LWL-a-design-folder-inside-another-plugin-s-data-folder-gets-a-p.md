---
trdd-id: PM2P2LWL
title: A design folder inside another plugin's data folder gets a project index and an ignore file written into it
column: backburner
status: tasked
created: 2026-11-18T10:33:59+0100
updated: 2026-11-18T10:33:59+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:59+0100
---

# A design folder inside another plugin's data folder gets a project index and an ignore file written into it

## Issue

Committed on 2026-11-18 in b633b5c without the USER's word: a test now pins that `trddgrep --design-dir <the janitor DATA design folder> board` treats that folder as a PROJECT corpus and writes `project_scope_index_3ps.db` and a `.gitignore` into it. The main session accepted this as "an ordinary folder passed as --design-dir" on a worker's reading of `src/lib/pillar/kinds.ts`; it read neither that code nor ran another folder for comparison. Whether writing into another plugin's data folder is wanted, or whether such a folder should get no index at all, was never decided.

## Task

Read the classifier, state what holds for any folder passed as `--design-dir`, and put the question to the USER. Change the test if the answer is "no index there".

## Acceptance

- [ ] The USER's answer is on this card; the test asserts it.

## Approval log

- 2026-11-18T10:33:59+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
