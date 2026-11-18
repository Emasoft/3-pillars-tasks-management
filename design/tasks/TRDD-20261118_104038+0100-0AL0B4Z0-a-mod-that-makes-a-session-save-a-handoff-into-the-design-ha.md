---
trdd-id: 0AL0B4Z0
title: A mod that makes a session save a handoff into the design handoffs folder before every compaction
column: todo
status: tasked
created: 2026-11-18T10:40:38+0100
updated: 2026-11-18T10:40:38+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:40:38+0100
---

# A mod that makes a session save a handoff into the design handoffs folder before every compaction

## Order

USER, 2026-11-18 (verbatim): "also add a new subfolder to the design folder: ./design/handoffs/ . All handoffs must go there. ask the mods-expert-developer agrnt to create a mod that enforce the saving of an handoff before every compacting in that folder."

The folder and its rule are the TRDD minted with this one. Builder: the mods-expert-developer agent.

## Constraints that hold for every mod of this plugin

- No MCP server (USER, 2026-11-03); native mod functions are preferred.
- Every function of the mod has an on/off switch; the mod has a debug-log switch, and its log lines are redacted from secrets.
- The plugin is self-contained: nothing of ai-maestro or of the janitor is read or called (USER, 2026-11-10).
- The folder is `<project>/design/handoffs/`, with the project rule of the drafts mod (`draftsFolder` in `hooks/requirements-drafts/logic.ts`): the home folder and a filesystem root are no project.
- A handoff is sanitized from secrets before it is written.
- The mod is not wired into `hooks/hooks.json` while the port of the mods is not enabled (TRDD-SODNXZNY).

## Open, for the design consult with the builder

- What "enforce" can mean with the mod API: whether an event before a compaction exists, whether it can refuse or delay the compaction, and what happens on an automatic compaction where nobody can answer.
- Who writes the handoff: the model in a turn (tokens) or the mod from facts on disk (the TRDDs in work, the last commits, the open questions).
- The name and the form of a handoff file, and what a session does with the newest one when it resumes.

## Acceptance

- [ ] The design consult is on this TRDD, with what the mod API allows, read from its documentation and not guessed.
- [ ] No compaction of a session in a project ends without a handoff file of that moment in `design/handoffs/`, shown by a test.
- [ ] The switches and the redacted debug log exist and have tests.

## Approval log

- 2026-11-18T10:40:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
