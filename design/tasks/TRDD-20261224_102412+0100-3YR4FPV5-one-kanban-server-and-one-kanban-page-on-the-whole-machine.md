---
trdd-id: 3YR4FPV5
title: one kanban server and one kanban page on the whole machine
column: backburner
status: tasked
created: 2026-12-24T10:24:12+0100
updated: 2026-12-24T10:24:12+0100
current-owner: user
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

## Acceptance

- [ ] ten calls at the same moment end with one server and one page, also with different config folders
- [ ] a server that does not answer is not replaced, and a server started without the launcher ends when one runs
- [ ] a call while the page is open starts nothing and opens nothing, and says so
- [ ] a call after the reader closed the page opens one page
- [ ] after the server was killed with a page open, the next call ends with that page connected again and no second one
- [ ] another program on the port does not stop the page
- [ ] the skill, the README and CLAUDE.md say it

## Approval log

- 2026-12-24T10:24:12+0100 — MANDATE issued by user (min-approval-requirement: user). Pre-approved: issuer authority >= required approver. No approval request was sent.
