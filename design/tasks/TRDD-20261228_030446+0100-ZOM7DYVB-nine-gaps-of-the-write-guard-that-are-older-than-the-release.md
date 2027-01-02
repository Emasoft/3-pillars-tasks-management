---
trdd-id: ZOM7DYVB
title: nine gaps of the write guard that are older than the release after 0.5.0
column: backburner
status: tasked
created: 2026-12-28T03:04:46+0100
updated: 2027-01-02T01:43:37+0100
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
approval-datetime: 2026-12-28T03:04:46+0100
---

# nine gaps of the write guard that are older than the release after 0.5.0

Found on 2026-12-28 by the mods expert while the write guard learned to follow the variables that a command sets itself (TRDD-F3A04NRW). Seven let a subagent write in design/ by a spelling that the guard does not read; one is about how the main checkout is found; one refuses a harmless report. By the probes of the expert they were there before that change, so it did not bring them. Whether 0.5.0 has them was not tried yet. The spellings are kept out of this card on purpose: they are in the report of 2026-12-28 02:57 under reports_dev/mods-expert-developer-agent, section Issues met.

## Acceptance

- [ ] each of the nine is tried on the code of that day and is closed, or written down as decided with the reason
- [ ] each closed one is held by a test that failed before
- [ ] the simulations of the guard (TRDD-PA2DC9T1) show no harmless command newly refused

## Notes

2027-01-02: the nine spellings are in the draft security advisory GHSA-qv37-wgjj-vc89 of this repository, which only its maintainers can see. The report named above is not in the repository. Publish the advisory only after the gaps are closed.

## Approval log

- 2026-12-28T03:04:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
