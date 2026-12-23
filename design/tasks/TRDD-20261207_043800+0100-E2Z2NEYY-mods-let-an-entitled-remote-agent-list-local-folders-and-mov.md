---
trdd-id: E2Z2NEYY
title: Mods let an entitled remote agent list local folders and move a file from design_dev into design
column: blocked
status: tasked
created: 2026-12-07T04:38:00+0100
updated: 2026-12-23T07:12:17+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T04:38:00+0100
relevant-rules: [66, 71, 73, 74, 76]
npt: [BKF4CA49]
depends-on: [TRDD-BKF4CA49]
blocked-by: [TRDD-BKF4CA49]
pre-block-column: backburner
---

# Mods let an entitled remote agent list local folders and move a file from design_dev into design

USER, 2026-12-07, verbatim: "design is tracked (project scoped) while design_dev is gitignored (local scoped), as with all *_dev folders. The artifacts inside those folders remain local, never pushed to github. When I say that an external agent can invoke a mod to move a file from the design_dev to the design, is because the remote agent received the message with the path to the local file in design_dev, examined it, and decide if move it into the design folder. The local folders of a project instance are still visible or accessible by entitled agents via mods that allow listing the dirst if and only if the remote agent has the right entitlements and the guarantoor confirm their identities."

Golden rules 66, 71, 73 and 74. It waits for the guarantor contract of TRDD-BKF4CA49, which is a draft: without a guarantor nothing can confirm the identity of a remote agent. Entitled titles: MANAGER, CHIEF-OF-STAFF, ORCHESTRATOR.

## Acceptance

- [ ] a remote agent whose identity the guarantor confirms, with an entitled title, can list the local folders, read a file in design_dev and move it into design
- [ ] any other agent, and any agent while no guarantor is registered, is refused; tests hold each case
- [ ] (derived by the main agent) a listing or read is confined to the folders of that project instance, also through a symlink or a .. path, and nothing is pushed to GitHub
- [ ] a file that may hold secrets is neither listed nor read, and a subagent cannot invoke these mods; tests hold both

## Notes

- USER, 2026-12-07, agreed that files that may hold secrets are excluded (rule 74).
## Approval log

- 2026-12-07T04:38:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:12:17+0100 — column → blocked. Set by fix from depends-on.
