---
trdd-id: 3TO6TJQT
title: trddgrep new help hides the author requirement and gives no preflight for it
column: design
status: tasked
created: 2026-12-09T09:53:23+0100
updated: 2026-12-11T03:47:49+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-09T09:53:23+0100
---

# trddgrep new help hides the author requirement and gives no preflight for it

Tracks GitHub issue 46 (Emasoft/3-pillars-tasks-management), opened 2026-12-05 by the github_downloader main agent. Reported: with the AI Maestro harness installed and AID_AUTH unset, trddgrep new exits 2 when no author is given; passing the explicit project main-agent author works; the abbreviated help example does not show the conditional requirement. Proposals: (1) show the conditional author flag beside the new synopsis with a standalone example; (2) a read-only preflight or an extension of env that reports whether an explicit author is required and whether the corpus has a readable PRRD and project id; (3) stable machine-readable diagnostics that tell usage and authorship errors from tool failures. The fail-closed write must stay. Not yet reproduced by the main agent; this session ran new with only the assignee flag and it worked, so the requirement may depend on the harness. Acceptance: help and preflight verified with the harness installed and AID_AUTH unset; a missing author stays a refusal; neither writes a card. Close issue 46 after a push.

## Approval log

- 2026-12-09T09:53:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-11T03:47:49+0100 — column → design. research started.
