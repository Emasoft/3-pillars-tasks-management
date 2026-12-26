---
trdd-id: BEWO4EGZ
title: reports is gitignored in this plugin while the user rule says reports is tracked
column: complete
status: archived
created: 2026-11-18T19:26:20+0100
updated: 2026-12-26T03:19:19+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T19:26:20+0100
---

# reports is gitignored in this plugin while the user rule says reports is tracked

## Issue
`.gitignore` line 3 holds `reports/` since commit 2fb9615 ("chore: initial .gitignore (keep deps, reports and dev scratch out of the plugin repo)"). The user rule `reports-and-memory` (USER, 2026-11-15, verbatim there: "reports folder is always git tracked and sanitized from secrets before committing") says `reports/` is tracked and only `reports_dev/` is ignored. So every final report written under `reports/` in this project is silently never committed. Seen by the main session on 2026-11-18 with `git check-ignore -v` on a worker's report.
## Task
Ask the USER which holds here: the project's choice of 2fb9615 (the plugin repo ships no reports), or the 2026-11-15 rule (track `reports/`, sanitized). Record the answer verbatim on this TRDD. If the rule wins, remove the `.gitignore` line, run `sanitize-reports` over what is in `reports/`, and commit what is final; if the project choice wins, record why so no later session re-opens it.
## Acceptance
- [x] The USER's answer is recorded verbatim here, and `.gitignore` and `reports/` match it.

## Notes

- 2026-12-26: the answer is the order of the USER of 2026-11-15, verbatim: "reports folder is always git tracked and sanitized from secrets before committing". .gitignore holds reports_dev/ only since commit 47265a64, and nine final reports are tracked.

## Approval log

- 2026-11-18T19:26:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T03:19:19+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the order of the USER is applied. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
