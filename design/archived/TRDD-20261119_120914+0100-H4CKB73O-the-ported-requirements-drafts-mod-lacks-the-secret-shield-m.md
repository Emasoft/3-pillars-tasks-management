---
trdd-id: H4CKB73O
title: the ported requirements-drafts mod lacks the secret-shield MIT credit in NOTICE
column: complete
status: archived
created: 2026-11-19T12:09:14+0100
updated: 2026-11-19T12:16:41+0100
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
approval-datetime: 2026-11-19T12:09:14+0100
parent-trdd: N1WOZXB3
implementation-commits: [03e9938]
---

# the ported requirements-drafts mod lacks the secret-shield MIT credit in NOTICE

## Task
The port of the requirements-drafts mod (TRDD-SODNXZNY) adapts patterns from the secret-shield mod of Singh-AP/awesome-claude-mods (commit 5bbf314, MIT, copyright Amrit Preet Singh), and hooks/requirements-drafts/logic.ts says "see NOTICE" at lines 73, 152, 160, 385, 661, 669, 685 and 704. But NOTICE had no such credit: grep -i 'secret.?shield|singh|amrit' on it exited 1. MIT requires the copyright and permission notice to ship with the adapted code.

## Acceptance
- [x] NOTICE section 3 credits the secret-shield mod and carries its MIT license text byte-equal to the mods repo NOTICE at f2722c5 lines 241-261.
- [x] Every "see NOTICE" comment in hooks/requirements-drafts/logic.ts points at a section that exists.

## Approval log

- 2026-11-19T12:09:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T12:16:39+0100 — closed by the main session: NOTICE section 3 (03e9938) holds the credit; license block byte-equal to the mods repo NOTICE at f2722c5 lines 241-261, checked with diff (exit 0).
- 2026-11-19T12:16:41+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix committed as 03e9938; both boxes verified.
