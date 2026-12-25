---
trdd-id: KVALLACC
title: the kanban helper leaves no trace of why it ended
column: complete
status: archived
created: 2026-12-24T20:12:41+0100
updated: 2026-12-25T12:47:31+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
key-phrases: [kanban-page]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-24T20:12:41+0100
---

# the kanban helper leaves no trace of why it ended

On 2026-12-24 a helper of the installed 0.3.0, started at 19:11:57, was gone by 19:14 at the latest, with its run file, while its page had been open at 19:12:06. Its idle timer is 10 minutes, so that did not end it. Its output goes nowhere, so nothing says whether it was a signal from outside or an error of its own. No Claude Code session of that day holds a record of ending it. Three other starts of the same day ended only by a kill of the main agent or by the idle timer, one of them after 43 minutes with a log attached; a repeat of the same command did not bring it back.

## Acceptance

- [x] a helper that ends writes when and why into its folder: the idle timer, the name of the signal, or the first lines of the error; readable by the user alone, no path and no token in it
- [x] the skill says it when it has to start a new helper less than 10 minutes after the last one ended with a page open
- [x] tests hold each of the three reasons

## Evidence

- 2026-12-24, built for the release after 0.3.0: the helper writes end.json (mode 0600, in its folder) with the time, the reason and the number of open pages. The call that starts the next helper says it when a page was open and the end is under 10 minutes old; a helper that was killed cannot write, and its run file, which stays, says so. Tests hold the idle time, the three signals, an error without folders and long hex strings, and the line of the launcher after a signal, after a kill and for an old end. The cause of the early end on 2026-12-24 is still not known: the system log of macOS says nothing about it.
- 2026-12-25: the test of the launcher failed once, in the first run of the whole suite; in 58 repeats it passed, 16 of them beside commands of the main agent that did not hit it. The cause is almost certainly the node-close hook of this machine. Tried with the order made sure: three orphans of Node that a background job starts during a command of the session are running when it ends and are ended with it. During the suite the hook reported such an end for a script in the temp folder, and ending the stand-in browser of the test by hand gives the same failure. The stand-in drops the mark of the session now, as the helper does.
- 2026-12-25: released with 0.4.0.

## Approval log

- 2026-12-24T20:12:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T23:54:51+0100 — column → dev by main-agent@3-pillars-tasks-management. built on 2026-12-24 for the release after 0.3.0.
- 2026-12-24T23:54:54+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for the release after 0.3.0.
- 2026-12-25T12:47:28+0100 — column → ai_review. released with 0.4.0.
- 2026-12-25T12:47:31+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; released with 0.4.0 on 2026-12-25.
