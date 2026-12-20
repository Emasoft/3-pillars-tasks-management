---
trdd-id: RT5X9GDC
title: HTML realtime kanban page fed by a reporter mod in every running Claude instance
column: backburner
status: tasked
created: 2026-12-20T19:56:27+0100
updated: 2026-12-20T20:51:54+0100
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
- Owner decision 2026-12-20 after probe e2: build the poller with parallel reads (50 at a time), one list per folder per tick, every fetch raced against 3 s, an overlap guard, a full scan only on the first report or a snapshot command. Known risk: one tick stalled 18.6 s in the probe, cause unmeasured.

## Probe results

- Probes a b c e g h, 2026-12-20, two contended runs in a scratch plugin under /tmp (agent report plus my read of its logs): a loopback fetch answered 200 in all 17 calls, median 4 ms, 2 of 17 over 100 ms, TCP and Unix socket and localhost and ::1 all work; one tick hung 35 s or more despite a 3 s timeout, cause unknown. b run file written by another process was read every tick. c timer fires while idle (28 fires in 60 s). g bind both loopbacks or use 127.0.0.1. h session id changes after /clear, session.start does not fire again, timer keeps running.
- Probe e scan cost: one read at a time fails (25.7 s and 55.7 s for 800 headers, start-up contended); 50 reads at a time pass (522 ms for 800 warm, 1054 ms for 462 real cards); incremental list median about 340 ms, not 50 ms. A touched file was seen within one tick (1.7 s). Folder mtime is not a design input: touch leaves it, a fastedit edit moved it (shell stat only), trddgrep move untested. External-disk fixture NOT RUN, worktree NOT tested, Desktop NOT run, run 3 stalled in session.start (cause unknown). Probes d and i still open.
- Correction of the lines above: against the approved gate probes a, c and e are NOT met (a only on the median, 2 of 17 over 100 ms is the agent's count and the logs show more samples over 100 ms; c fires but most were skipped; e first scan 25.7 s and 55.7 s, incremental median about 340 ms). The 50-at-a-time scans (522 ms, 1054 ms) are warm re-reads, no cold parallel read was timed. The polling changes in the plan are proposals that wait for the owner. Run 1 detection of a touched file took about 29 s when scans blocked ticks.
- Owner decision 2026-12-20: time a cold parallel read first, before any polling code. The first cold set (design/archived) was not cold: its files were accessed within 10 hours, reader unknown (the main agent's board and lint runs are the likely one). The agent is asked, by a message queued and not confirmed delivered, to take files not accessed for over 10 hours under node_modules, with a self-enforced 25-minute cap. Cold cannot be guaranteed without a cache purge; the result will be labelled first read by the probe, cache state unknown.
- Wording of the line above, corrected: all 245 files of design/archived have an access time within the last 600 minutes (a find listed 245 lines); the reader is unknown, the main agent's board and lint runs are only the likely one. Cold probe order amended: the cold read comes after 30 s idle, preceded by a warm control read, with an atime check and the size distribution of the cold files. Change detection from list entries works for writers that move the modification time; a writer that preserves it (cp -p, rsync -t, git restore) is untested.
- Echo server of the probe agent: still listed at about 20:38 local, gone by 20:41 local (ps -p 61457 -o etime printed only the header). Its script sets a 15 minute exit (echo.mjs, the setTimeout of 15 * 60 * 1000), so the earlier note that the timer did not hold was wrong: the server was probably a restart of run 3 still inside its 15 minutes. Cold-set caveat: node_modules files are a poor proxy for 1 to 4 KB card headers even if cold; the cold number may not answer the polling question.
- Probe e2 list and hang: one list call after 41 s idle, five each: design/tasks 462 entries median 205 ms (103 to 333), fixture 800 entries median 175 ms (108 to 471). With every fetch raced against 3 s: one tick (73) still took 18.6 s, about 12 s of it outside the fetches, cause not measured; the idle window ran about 103 s, not 3 minutes. The probe's own report at that moment: fired 75, started 73, finished 72, skipped 2, raceTimeouts 0, tick 73 open 9.3 s. A hang is not ruled out.
- Probe e2 first reads, per the agent, one run at load 55 to 90: 800 files, first 4096 bytes, 50 at a time, cache state unknown: 2576 ms and 2879 ms on two sets; immediate repeats 1253 and 2345 ms; warm control of 20 reads 28 ms.
- Probe e2 limits: access time is not updated on this volume in a two-file test, so the cold sets came from node_modules folders; batch-size runs (376, 127, 44, 50 ms for batches 10, 25, 50, 100 on 200 files) are one run each and partly cached, not comparable; 247 to 305 of 800 files are 1 to 4 KB.

## Approval log

- 2026-12-20T19:56:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
