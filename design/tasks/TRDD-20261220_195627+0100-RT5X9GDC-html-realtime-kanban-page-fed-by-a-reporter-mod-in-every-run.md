---
trdd-id: RT5X9GDC
title: HTML realtime kanban page fed by a reporter mod in every running Claude instance
column: backburner
status: tasked
created: 2026-12-20T19:56:27+0100
updated: 2026-12-20T20:26:44+0100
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
approval-datetime: 2026-12-20T19:56:27+0100
---

# HTML realtime kanban page fed by a reporter mod in every running Claude instance

A single-page HTML kanban shows the column of every TRDD card of every running Claude instance, live and read-only. The owner's words are in the Owner section. The plan is kept outside the repository.

## Owner

- 2026-12-20, verbatim: you haven't created the kanban html page, showing the current state and column of each TRDD across all claude running instances (the not running instances are ignored, because to do this a mod must run in each instance that watch the design/tasks/ folder and report any change to the TRDD cards for that instance. so if the instance is not running, there is no mod to report the updates and refresh the html page in realtime). Of course the mod in each instance must listen to a special remote hook launched by the html page so it can report the full status of its TRDDs when requested (at the loading of the html file, arguably). Consult the mods-expert about this architecture, and create the /show-realtime-kanban skill going in plan mode.
- 2026-12-20, verbatim: i'm focusing on the single page html version of the kanban now. those previous ideas were about the mod version of the kanban (that is constrained due to limited screen space in the terminal or in claude desktop).
- 2026-12-20, verbatim: the html kanban page sgould have no horizontal or vertical size limits. scrollbars will let the user scroll across all hundreds and hundreds of TRDDs on all columns.
- 2026-12-20, verbatim: note that the html kanban is limited in something else: it is read only. the user canno interact with it. i can only watch as in realtime the TRDDs cards moves from one column to another. put some nice animation there.

## Acceptance

- [ ] Two real sessions and one on another project show every card on the page within 2 s of the first report, with the measured time written here

## Design

- Owner answers 2026-12-20: each instance reports its project plus its LOCAL design folder, no USER root; run the probes now; the helper process is started only by the skill (open again, see below).
- Design: a reporter mod polls the design folders with a clock timer and posts deltas with http fetch; a plain-Node helper on 127.0.0.1 serves the page and an event stream and queues a snapshot command for every instance when a page connects; the page is spectator-only with no size limit and a FLIP animation; a skill starts the helper and opens the page.
- Gate: phases 2 to 6 wait on probes a, b, c, e, i, on probe d with or without the node-close opt-in marker, and on the owner decision about the helper start.
- The mod-pane kanban cards LMWUIMEM and DSAIGCOU are a different, later task and are not touched here.
- Owner decision 2026-12-20: the skill starts the helper with the --detach marker that node-close documents. Probe d with the marker is still unmeasured: the command was refused twice by the guard (0.76, 0.77).
- Unread: whether node-close also ends a process kept by the marker on a foreground command when the starting session exits, and whether the marker works as a script argument. Probe d part 2 must measure both before the helper is built.

## Approval log

- 2026-12-20T19:56:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
