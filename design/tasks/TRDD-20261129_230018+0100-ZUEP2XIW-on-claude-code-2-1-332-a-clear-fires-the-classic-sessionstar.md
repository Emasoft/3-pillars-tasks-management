---
trdd-id: ZUEP2XIW
title: On Claude Code 2.1.332 a clear fires the classic SessionStart but not the mod session.start, contradicting hooks/plugin-setup/start.ts
column: backburner
status: tasked
created: 2026-11-29T23:00:18+0100
updated: 2026-11-29T23:18:58+0100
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
approval-datetime: 2026-11-29T23:00:18+0100
---

# On Claude Code 2.1.332 a clear fires the classic SessionStart but not the mod session.start, contradicting hooks/plugin-setup/start.ts

Found by the box-6 probe of TRDD-SODNXZNY (report reports/mods-expert-developer-agent/20261129_215949+0100-sodnxzny-box6b.md, Found while probing item 1): in 2 of 2 tries a /clear produced classic.SessionStart settled in the engine log but no session.start settled within 90 s. The comment in hooks/plugin-setup/start.ts says session.start fires again at a /clear or a resume. Resume was not tested; a /clear with no switch changed was not tested. Task: measure /clear and resume with no switch changed, then either fix the comment and anything that relies on a re-run at /clear, or record why the probe result does not hold. Acceptance: - [ ] /clear and resume each measured once with no switch changed, engine lines quoted. - [ ] start.ts comment matches the measurement.

## Approval log

- 2026-11-29T23:00:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Acceptance

- [ ] /clear and resume each measured once with no switch changed, engine lines quoted.
- [ ] The comment in hooks/plugin-setup/start.ts matches the measurement.
