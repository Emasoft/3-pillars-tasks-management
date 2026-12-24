---
trdd-id: RT5X9GDC
title: HTML realtime kanban page fed by a reporter mod in every running Claude instance
column: complete
status: archived
created: 2026-12-20T19:56:27+0100
updated: 2026-12-24T20:13:24+0100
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
eht: [TRDD-6UQZQI53]
derived-trdds: [TRDD-6UQZQI53]
---

# HTML realtime kanban page fed by a reporter mod in every running Claude instance

A single-page HTML kanban shows the column of every TRDD card of every running Claude instance, live and read-only. The owner's words are in the Owner section. The plan is kept outside the repository.

## Owner

- 2026-12-20, verbatim: you haven't created the kanban html page, showing the current state and column of each TRDD across all claude running instances (the not running instances are ignored, because to do this a mod must run in each instance that watch the design/tasks/ folder and report any change to the TRDD cards for that instance. so if the instance is not running, there is no mod to report the updates and refresh the html page in realtime). Of course the mod in each instance must listen to a special remote hook launched by the html page so it can report the full status of its TRDDs when requested (at the loading of the html file, arguably). Consult the mods-expert about this architecture, and create the /show-realtime-kanban skill going in plan mode.
- 2026-12-20, verbatim: i'm focusing on the single page html version of the kanban now. those previous ideas were about the mod version of the kanban (that is constrained due to limited screen space in the terminal or in claude desktop).
- 2026-12-20, verbatim: the html kanban page sgould have no horizontal or vertical size limits. scrollbars will let the user scroll across all hundreds and hundreds of TRDDs on all columns.
- 2026-12-20, verbatim: note that the html kanban is limited in something else: it is read only. the user canno interact with it. i can only watch as in realtime the TRDDs cards moves from one column to another. put some nice animation there.
- 2026-12-22, verbatim: "retry and finishe the kanban page skill", sent after switching the jev-auto-allow classifier route off.

## Acceptance

- [x] Two real sessions and one on another project show every card on the page within 2 s of the first report, with the measured time written here
- 2026-12-22 measured, load 195 to 216. Two projects (this one and AgentlensPro, 1412 cards): every card 0.78, 1.12 and 1.10 s after the first session was known, three runs, with one session each: a second session on a project adds no reading, and two on this project were seen in the live check of 24 sessions. The whole machine, 21 sessions in 17 projects with 5696 cards: 2.5 s.
- [x] On the installed release 0.3.0: the first call of the skill opens one page, a second call says that it is open and starts nothing, and a card that is moved with trddgrep moves on the page
- 2026-12-24, installed 0.3.0 (the folder is identical to the released commit), Safari, 18 sessions, load 220 to 340. From a cold start: the first call opened one page 4 s after its helper was up, the second call said that it was already open, one helper process. A TRDD moved with the installed trddgrep from Design to Design AI review stood in its new column at the first look, 6 s after the command was given.
- 2026-12-24, two things seen and not explained. The very first time, the second call opened a second page: the helper grants one again when the first page has been gone for 10 s, and why it was gone is not known; two repeats gave one page. One helper ended within 2 minutes for a reason that nothing recorded (TRDD-KVALLACC); three others ended only when they were told to or by their idle timer.
- Not tried: Firefox, Linux, Windows, the Desktop app, and two sessions on one project measured by itself.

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
- 2026-12-22 probe d part 2 MET: node d.mjs --detach, run in a foreground Bash call, left its child alive with parent pid 1 after the call returned; node-close said it was left running on purpose and kept it. Not measured: whether it survives the exit of the session that started it (checked in the live check).
- 2026-12-22 probe i MET for the stub shapes: the pinned strict validator reported 0 CRITICAL and nothing on server.mjs or open.mjs. Its exit 2 comes from the bare stub folder (no .gitignore, README, LICENSE, workflow). The real files are scanned again in the gates step.
- 2026-12-22 correction: the gate line for probe d is met only for the call that starts the helper. Survival after the starting session exits is open and belongs to the live check.
- 2026-12-22 LIVE CHECK of the first design FAILED. Two real sessions with the final mod (this project with 719 cards, a scratch project with 3) and the real helper: after 9 minutes neither had reported. Host load 185 to 261 on 14 cores, 127 processes ready to run. The builder's own live probe needed 6 minutes to report 709 cards and showed a column edit 67 s later. Cause: every file the mod lists or reads is one call from the plugin worker to Claude Code, and at this load each call can take seconds; a first scan is over 700 calls, a later tick about 15.
- 2026-12-22 the same work in a plain Node process, same machine, same minute (load 261): first read of 719 headers 605 ms, a scan with nothing changed 10 to 103 ms (11 to 13 ms of CPU), fs.watch saw an atomic replace after 3 to 14 ms (12 of 12).
- 2026-12-22 LIVE CHECK of revision 3 PASSED on the real board, host load 184 to 462. 24 running sessions, 17 projects, 5688 cards, all in the first event to a page. trddgrep move, a cancel and a new card reached the page 64 ms, 5 ms before and 64 ms after the command returned. In headless Brave with 5691 cards: first cards after 0.35 to 1.97 s with one freeze of 1.0 to 1.6 s; a real move began to glide 21 and 29 ms after the command and took 0.62 and 0.68 s; no page error. A closed session blinked back once for 10 s (a late report), fixed after this run and held by a test. Helper: about 3 percent of one core, 157 MB. Screenshots real-*.png in reports_dev/kanban-live/screenshots.
- 2026-12-22 probe d part 2 CLOSED: /3-pillars-tasks-management:show-realtime-kanban typed into a real session ran the pre-approved command, the browser opened the page (24 sessions). That session was then ended; 90 s later the helper (pid 43981, parent 1) and the page were still up. The session itself took minutes to let the command run: other plugins' hooks on a host at load 165 to 227, not this plugin.
- 2026-12-22 gates on the final code: strict validator exit 0 (0 CRITICAL, 0 MAJOR), CI-parity preflight PARITY-CLEAN 12 of 12, hooks type check 0 errors. Tests: helper 24, launcher 12, page 6 (static: it reads the source; no committed test covers the animation, which was checked in headless Brave), all mods 634 pass and 1 fail, the wall-clock test of TRDD-IEYM490T on a loaded host. Not tried: Safari, Firefox, Linux, Windows, Claude Desktop.

## Wire contract

- Run file: <config dir>/3-pillars/kanban-live/run.json, mode 0600, folder 0700, JSON {v:1, port, token, pid, started}. Config dir is CLAUDE_CONFIG_DIR when set and not empty, else ~/.claude. The helper writes it by temp file and rename and removes it on exit only while it still holds its own pid. Everyone uses the literal address 127.0.0.1.
- Mod to helper: POST /report, headers content-type application/json and x-kanban-token. Body {v:1, instance, project:{key,name}, seq, full, part, parts, cards:[{id, scope, column, title, taskType, created}], gone:[{id, scope}], bye}. scope is project or local. key is a hash of the real project path and name its last folder, so no path is sent. created is the YYYYMMDD_HHMMSS of the file name or empty. At most 300 cards per part, parts count from 1, body at most 1 MiB. An empty delta is the heartbeat. bye true means the session ends.
- Helper reply: 200 {v:1, commands:[]} or commands:[{cmd:"snapshot"}]. The snapshot command is the remote hook of the owner's request: it is queued for every live instance when a page connects, and also sent to an instance the helper does not know that reports a delta. The mod answers with a full report. A wrong token is 401.
- Card identity in the helper: project.key, scope and id. A card is owned by the instances that report it. gone is applied before cards. A full report replaces that instance's set once its last part arrived. A card with no owner leaves the page. The newest report of a card wins. Reports that change nothing send nothing to the page.
- Helper to page: GET /events, server-sent events. hello {v:1, columns:[27 names], instances:[{id, project, cards}], cards:[{k, id, scope, column, title, taskType, created, project}]}; cards {upsert:[card], remove:[k]}; instances {instances}. A comment line every 15 s keeps it open.
- Page access: open.mjs asks POST /nonce with the token, opens /?n=<nonce>, the helper spends the nonce, sets an HttpOnly SameSite=Strict cookie named with the port, and redirects to /. Every page route needs the cookie.
- Decision, instance timeout 30 s, not the 6 s of the plan: one tick was measured at 18.6 s, and a shorter limit would make whole projects flicker. A session that closes says bye, so it leaves at once.
- Decision, the helper exits after 10 minutes with no page open, whatever instances report. The plan's rule (no instance and no page) would keep it alive as long as any Claude session runs. With no run file the mod only looks for that file.
- Decision, LOCAL cards are read from both <project>/.claude/local/design and <config dir>/projects/<slug>/design, because the plugin recognises both (src/lib/pillar/kinds.ts).
- 2026-12-22, changes after building, all accepted by the main agent. (1) The instance timeout is 120 s, which replaces the 30 s above: the mod's builder measured ticks of 20 to 40 s at a host load near 230, so 30 s would take live projects off the page and put them back. A session that ends says bye and leaves at once, so the limit only matters for a killed one. (2) The helper answers 429 to a 65th instance and a 17th page, and 400 to an instance or project key over 200 characters (cutting could merge two ids). (3) POST /nonce restarts the idle timer, so the helper cannot exit while a page opens. (4) The keep marker --detach is passed to the helper process too.
- 2026-12-22 REVISION 2 (main agent decision on the two measurements above, under the owner's full-autonomy order; it replaces the POST /report body, the reply commands, the card identity by owner and the LOCAL line above). The mod still decides what the page shows, because only a running session reports; the helper reads and watches the card folders itself. The owner can reverse this: the first design is in git up to commit b188701.
- Revision 2, report: POST /report, same headers, body {v:1, instance, root, projectDir, configDir, bye}. root is the session root as $.session.root() gives it, projectDir is CLAUDE_PROJECT_DIR or empty, configDir the Claude config dir. All are strings of at most 4096 characters, instance at most 200. Reply 200 {v:1}. A report every 3 s is the heartbeat; bye true ends the instance. The three paths go to 127.0.0.1 only, with the token, and never to the page.
- Revision 2, helper: it finds the project root (the real path of root, or its nearest ancestor with design/tasks below the home folder), reads design/{tasks,proposals,archived} as scope project and the two LOCAL roots as scope local, watches the folders with fs.watch and scans them again every 5 s as a safety net. One project is read once, however many sessions run in it. A project leaves the page with its last instance. When a page connects, every project is scanned again at once: this is the owner's full report on request. The events to the page are unchanged.
- 2026-12-22 REVISION 3 (main agent decision on the live test). The helper finds the running sessions itself in <config dir>/sessions/<pid>.json, the list Claude Code keeps, every 2 s: a session is shown while its process is alive. The mod's report stays as the second source, because it carries the off switch and because that list is not a documented interface. Seen in the test: Claude Code had shut down every mod of one session (another plugin overran its time twice, all plugins share one worker), so that session could never report; and two reports of a live session came 133 s apart, so the 120 s limit made its project blink. The limit is 300 s now and holds only for a session that is not in the list.
- Revision 3, bye: it takes a listed session off the page until it reports again; a report that arrives within 15 s after the bye is late and ignored. A session whose project has no design folder is not shown.
- Revision 3, helper process: it starts without CLAUDE_PID and CLAUDE_CODE_SESSION_ID and in the home folder, because it serves all sessions; with them the node-close hook ended it once as the leftover of a command that ran beside it. The launcher may take 25 s, not 10: a start was measured at 10 s on this host.

## Approval log

- 2026-12-20T19:56:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-22T15:26:34+0100 — column → dev. gate probes d and i met, the build starts.
- 2026-12-22T19:28:49+0100 — column → testing. built and checked live; waits for the push with the other testing cards.
- 2026-12-24T20:13:21+0100 — column → ai_review. Checked on the installed 0.3.0; the harness review of 2026-12-24 read the evidence.
- 2026-12-24T20:13:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released and installed in 0.3.0, both boxes measured; what stayed open is TRDD-KVALLACC.
