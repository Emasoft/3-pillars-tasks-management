---
trdd-id: 0L8OPJFX
title: kanbangrep the fourth 3-pillars tool for kanban queries and a live kanban snapshot
column: backburner
status: tasked
created: 2026-11-05T03:36:20+0100
updated: 2026-11-18T01:50:14+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:20+0100
---

# kanbangrep the fourth 3-pillars tool for kanban queries and a live kanban snapshot

Item 13 (staging list v4, 2026-11-04, feature).

The owner, verbatim, 2026-11-04: "no, the fourth tool, probably never made, was kanbangrep. it allowed a fast query of the TRDD currently present in a given column, and other kanban specialized functions. nothing that could not be done with trddgrep, since the kanban lives in the TRDD cards, but it is more simple and optimized for the orchestration functions. it was also required to synch a girhub project to the current cards state, but in the end we dropped that requirement. it could still be added as an option, for those using github projects. but currently very few are using the github projects. but the planned 3-pillars kanban mod will surely use kanbangrep to quickly extract the kanban status to display the full kanban of every group or project. the kanbangrep was required to save a buffer/cached image of the kanban data from all TRDD cards refreshed at each change via file momitoring, so it was fast enough to update the kanban mod ui panel in realtime."

## Owner's order, verbatim, 2026-11-04

first create the kanbangrep and its index cache first. the mod cannot work without it. then test it and if it works and verify its fast enough (it must be in rust, since it must scan all trdd of all claude projects in realtime, even if helpee by a file monitor). if it is fast enough then you can publish the plugin new version with it and start working on the mod using the mod-expert-developer-agent.

Earlier, the owner said the tools "should be written in typescript or javascript or compiled from rust".

The user-wide rule governance-trdd-kanban.md says "No kanban CLI, board=trddgrep" (project Claude's note; changing the user rule needs the user). This decision supersedes that line when kanbangrep ships.

## Approval log

- 2026-11-05T03:36:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Done when

- [ ] gates A and B of plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md) pass
- [ ] plan card K132 (release inputs staged) is complete

## Decisions (2026-11-05)

- The plan copy committed in c512ee2 is a read-only snapshot. Once P06 creates the plan cards, the cards are canonical, and each names this card in its body. Inventory refinements go onto the cards with trddgrep. Extra tool-usability cards are filed after P06, outside its count gate.
- 2026-11-18: step P02 of plan rev 3 (section 9: build the presence-parity fixture, then send the janitor its SHA and digest) is CANCELLED with its two cards TRDD-MATJV4UL and TRDD-RM8LFBHI. TRDD-QOTJU5XU removed the presence gate that the fixture tested (commit 29a7301) and then the fixture itself (commit 487afe9). Checked on 2026-11-18: one line of the plan file names P02 (its own entry) and no other card names it as a prerequisite. The plan file was not edited.
