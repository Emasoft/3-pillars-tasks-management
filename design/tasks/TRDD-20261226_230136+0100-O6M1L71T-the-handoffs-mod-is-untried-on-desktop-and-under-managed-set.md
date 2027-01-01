---
trdd-id: O6M1L71T
title: the handoffs mod is untried on Desktop and under managed settings, with corrections to three closed cards
column: backburner
status: tasked
created: 2026-12-26T23:01:36+0100
updated: 2026-12-26T23:17:11+0100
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
approval-datetime: 2026-12-26T23:01:36+0100
---

# the handoffs mod is untried on Desktop and under managed settings, with corrections to three closed cards

TRDD-XHHL29MP was closed on 2026-12-26 with its probes 5 and 6 named as handed to the USER, before the USER had been told. They cannot be run from a terminal session on this machine: one needs a machine whose settings are managed by an organization, the other the Desktop app.

## Acceptance

- [ ] on a machine with managed settings it is known whether the hook of an installed mod runs at a compaction, or the USER says that this does not matter
- [ ] in the Desktop app a compaction leaves a handoff file with the last commits in it, or it is known what fails

## Notes

- Correction to TRDD-0AL0B4Z0: its live evidence is one session (id ed077ba8) with five compactions, all automatic. No live compaction typed by a person was seen with this mod.
- The compaction of 2026-12-24 22:02 has no handoff because the mod was not loaded: the transcript shows the plugin installed for this project at 18:58 that day and no reload before 04:57 of the next day; the first handoff is of 05:00. Before 18:58 the plugin was installed for an old scratch folder only and was switched off here.
- TRDD-0AL0B4Z0 and TRDD-4CMN5E0B were closed after a reading that was cut. Read whole afterwards: they hold defaults that wait for the word of the USER and that the main agent let stand under the delegation of 2026-12-25. Handoffs: Q1 (a handoff names the cards in work and the last commits, not what the session was doing) and Q3 (nobody commits or prunes the files). Drafts: U1 (in a linked worktree the draft goes to the main checkout), U4 (a save fails with a message when the folder cannot be looked at) and U7 (no draft is saved in the home folder). Open cards beside them: TRDD-J29UO1OT, TRDD-IQZ5MOOG, TRDD-TCMHUJ55.
- Correction to TRDD-4CMN5E0B: its box on type check and lint was ticked with the type check alone. The lint of the whole tree was run afterwards: exit 0, no finding.
- Without a handoff go on, all together: a session outside a project; the switch handoffs.save turned off; a compaction nobody typed whose handoff could not be written; a compaction of a subagent; a hook that the engine skips.
- The Desktop app is installed on this Mac, so the second probe may be possible here after all; the words above that it cannot be run from a terminal session were not checked against that.
- The list of defaults above is not whole. Handoffs, also: Q2 (cards in todo and blocked are left out), Q4 (the exceptions), Q5 (how the session learns of the handoff after a compaction), Q6 (none on /clear), Q7 (an automatic compaction is never refused), Q8 (a plain file, not a TRDD). Drafts, also: U2 (the project path and the repository are written empty), U3 (the design folder is made where there is none), U5 (no switch for the first-save notice), U6 (the script has no option for all projects at once).
- The lint is run with --quiet, so exit 0 means no errors; warnings are hidden. The type check of the whole repository is owed: on 2026-12-26 at 23:05 it failed with 25 errors in src/scripts/trddgrep.mjs, which another agent was editing.

## Approval log

- 2026-12-26T23:01:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
