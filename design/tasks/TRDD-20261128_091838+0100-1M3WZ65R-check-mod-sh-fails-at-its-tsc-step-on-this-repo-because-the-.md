---
trdd-id: 1M3WZ65R
title: check-mod.sh fails at its tsc step on this repo because the root tsconfig covers src only
column: backburner
status: tasked
created: 2026-11-28T09:18:38+0100
updated: 2026-11-28T09:18:38+0100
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
approval-datetime: 2026-11-28T09:18:38+0100
---

# check-mod.sh fails at its tsc step on this repo because the root tsconfig covers src only

Found by the mods-expert-developer agent in increment 3 of TRDD-P0F9IGRW (report reports_dev/mods-expert-developer-agent/20261128_080816+0100-p0f9-inc3.md): check-mod.sh, the mod check of the mods-expert-developer plugin, stops with '== FAIL: tsc' on the working tree and on a clean HEAD checkout, with 29 error lines under src/ (by the agent's report, from a TypeScript 5 run), while npm run typecheck (tsc 7) and npm run typecheck:hooks report 0. Its later step 'hook files checked' was not run; the agent expects it to fail too, because the root tsconfig.json includes only src/**/*. Until this is settled, the mod gate of TRDD-P0F9IGRW increment 5 is npm run typecheck:hooks at 0 plus claude plugin test on a folder holding only the mod's own tests. To do: read the 29 errors, decide whether they are real in src/ or an artifact of check-mod.sh running another tsc on the root tsconfig, and fix the source or report the script problem to the mods-expert-developer plugin (not this repo).

## Approval log

- 2026-11-28T09:18:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
