---
trdd-id: LE616B2W
title: Live secrets of the session environment were written into two worker scratch files
column: backburner
status: tasked
created: 2026-11-18T10:33:44+0100
updated: 2026-11-18T10:33:44+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:44+0100
---

# Live secrets of the session environment were written into two worker scratch files

## Issue

Reported by the janitor heartbeat on 2026-11-18 (finding CRED-002, its proposals TRDD-3TCKEJ48 and TRDD-FPZKE47B): the values of AGENTROUTER_API_KEY and BAI_API_KEY are written in `reports_dev/lean-worker/t1.txt` (line 301) and `reports_dev/lean-worker/t3.txt` (line 288). Both files are untracked and ignored by git. They were written by a worker of the fan-out wave of that day (which one was not established; the main session did not open the files). A value on disk can survive in snapshots and backups.

## Task

The USER decides on the janitor's two proposals and on rotating the two keys. Find which worker command wrote the environment into a file (a test output that prints `env` is the likely source) and stop it at the source. No file with a secret is sent to an outside model.

## Acceptance

- [ ] The two files no longer hold the values; the USER has decided on rotation; the command that printed the environment is named on this card.

## Approval log

- 2026-11-18T10:33:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
