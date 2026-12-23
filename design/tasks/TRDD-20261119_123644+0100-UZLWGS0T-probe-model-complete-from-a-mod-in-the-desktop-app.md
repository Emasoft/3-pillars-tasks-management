---
trdd-id: UZLWGS0T
title: probe $.model.complete from a mod in the Desktop app
column: todo
status: tasked
created: 2026-11-19T12:36:44+0100
updated: 2026-11-29T15:42:12+0100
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
approval-datetime: 2026-11-19T12:36:44+0100
parent-trdd: N1WOZXB3
derived: true
derived-kind: npt
---

# probe $.model.complete from a mod in the Desktop app

## Task
The requirements converter (TRDD-WYTB5TM5) runs Haiku through the mods API call $.model.complete. No card or document in this repo says that call works when the mod runs in the Claude Desktop app, not only in the terminal. Carried from the mods-expert-developer repo card 7K4KVGAM before that card closes.
## Acceptance
- [ ] A scratch mod calls $.model.complete in the Desktop app, and the result (a completion, or the exact error) is recorded on this card with the Claude Code and Desktop versions.
- [ ] If it does not work, TRDD-WYTB5TM5 gets a line naming the fallback the converter uses in the Desktop app.

## Approval log

- 2026-11-19T12:36:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

- 2026-11-29 (main agent): not started. The probe tool of the mods plugin drives a terminal session, not the Claude Desktop app, so this card needs another way to drive Desktop. A candidate is the computer-use plugin, not tried yet. Until one is chosen, trddgrep next keeps offering this card; it is not blocked by another card.
