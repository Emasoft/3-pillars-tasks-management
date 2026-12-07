---
trdd-id: KZX8WIU8
title: the design guard sees the targets of a script file or a patch file
column: backburner
status: tasked
created: 2026-12-07T13:15:34+0100
updated: 2026-12-07T13:15:38+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T13:15:34+0100
npt: []
relevant-rules: [66, 67]
---

# the design guard sees the targets of a script file or a patch file

Gap of the design guard (fb530ff, TRDD-SIADVR8L), from the builder report (reports_dev/mods-expert/20261207_113548+0100-design-guard.md, private). A subagent that writes through a script file (sh x.sh, python x.py, npm run, make) or a patch file given to git apply or patch gets past: the guard reads only the command text. Options: refuse a subagent running a script it wrote in the same run, read patch targets, or rely on the after-the-fact design/ diff of SIADVR8L.

## Approval log

- 2026-12-07T13:15:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
