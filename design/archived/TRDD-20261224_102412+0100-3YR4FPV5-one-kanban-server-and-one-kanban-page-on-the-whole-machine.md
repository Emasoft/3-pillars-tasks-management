---
trdd-id: 3YR4FPV5
title: one kanban server and one kanban page on the whole machine
column: complete
status: archived
created: 2026-12-24T10:24:12+0100
updated: 2026-12-24T22:13:01+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: user
task-type: feature
min-approval-requirement: user
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: user
approved: true
approval-judge: user
approval-datetime: 2026-12-24T10:24:12+0100
---

# one kanban server and one kanban page on the whole machine

## Order of the USER, 2026-12-24

> ensure that the kanban page server is a single process in the whole system, and that if multiple agents invoke it, it will never spawn multiple servers or multiple pages. instead it will detect if the server is already on and do nothing.

## What is wrong today (read in the code)

- The launcher takes a lock beside the run file, and the run file is in the config folder. Two sessions with different CLAUDE_CONFIG_DIR get two servers.
- A server that does not answer /health within 2 s counts as dead, and a second one is started. On a loaded machine that happens to a live one.
- A launcher that gives up after its own 20 s frees the lock while its server is still starting. The next one starts another.
- Nothing stops a server that is started without the launcher.
- Each call opens a page, also when one is open.

## Design

1. The system decides, not a file: the server binds a fixed port of the loopback, derived from the user. Two processes can never hold it, it is free again the moment the process ends, and it does not depend on config folder, load or launcher. A server that finds its port taken asks who is there: one of the same user, or one that does not answer, and it ends; another program, and it takes the next of three ports. After binding it also asks the later ports, in case an older server had to go there.
2. The launcher starts a server only when nobody holds the port, and takes the end of its own server as "one is running already".
3. The run file is in one place for the user, under the home folder. The server also writes it into the config folder of each session that calls, where the mod looks for it, and lists the sessions of each of these folders.
4. The server grants a page: only when none is connected, and to one caller. The grant holds until the page has connected or its address has expired; a page that disconnects keeps its place for some seconds, because a reload looks the same. Another caller waits, and then says that the page is open and does nothing.
5. A server that was killed while a page was open leaves a note. The next one keeps the cookie of that page valid and waits for it for some seconds, so the old page comes back by itself and no second one is opened beside it.
6. One case is not "do nothing", on purpose: the server runs and no page is open, because the reader closed it. Then the call opens the page, so there is one again.
The order at the top is of the USER. The rest of this TRDD, also this design and its point 6, was written by the main agent, although the header names the USER as creator.
Limits: a page that disconnected keeps its place for 10 s, one of a killed helper for 15 s, and an address that was given out for 60 s. A page that needs longer to come back meets a second one. A helper that does not answer is known by the run file under the home folder; one that hangs is not recognised by a caller with another HOME, who then gets a second helper after 15 s.

## Acceptance

- [x] ten calls at the same moment end with one server and one page, also with different config folders
- [x] a server that does not answer is not replaced, and a server started without the launcher ends when one runs
- [x] a call while the page is open starts nothing and opens nothing, and says so
- [x] a call after the reader closed the page opens one page
- [x] after the server was killed with a page open, the next call ends with that page connected again and no second one
- [x] another program on the port does not stop the page
- [x] the skill, the README and CLAUDE.md say it

## Evidence

- 2026-12-24, 5b66b203, at a load average of 160 to 185: tests/realtime-kanban-server.test.mjs has eight tests for this and tests/realtime-kanban-open.test.mjs four, which passed whole in three later runs of the server file and one of the launcher file; before that two of them failed once, because the test read the run file that a killed helper had left. Ten launchers at the same moment from five config folders: one helper alive, one address given, nine answers that the page is open. In a real browser (Brave, headless): first call, call while open, call after SIGKILL of the helper, call after the page was closed gave 1, 1, 1 and 2 windows and always one connected page. A helper stopped with SIGSTOP was not replaced. Not tried: Windows, Linux, Safari and Firefox. Two accounts of one machine have one helper each, because the cards of one are not the other's to read.
- 2026-12-24: 0.3.0 (aa819a69) is published and installed. The four suite runs of that publish passed on this machine: two before the version bump (99 pytest tests each, which run every node test file) and two inside the push. On GitHub the runs of 0.3.0 failed on two other things (TRDD-HNBZOTR4). With the installed plugin: one helper, one page, and a call while the page was open said so and opened nothing. On the very first try the second call did open a page. The system log says why: Safari was quit at 19:00:30, five seconds after the page had opened, so no page was open any more, and more than 10 s later the helper gave the next caller an address. Safari started again at 19:01:00 and brought the old tab back without its access. The text of such a tab is TRDD work of its own.

## Approval log

- 2026-12-24T10:24:12+0100 — MANDATE issued by user (min-approval-requirement: user). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T10:55:50+0100 — column → dev. ordered by the USER for the release in progress.
- 2026-12-24T11:10:40+0100 — column → testing. waits for one full suite run.
- 2026-12-24T22:13:01+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released in 0.3.0, installed, and every box is met.
