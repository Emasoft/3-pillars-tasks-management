---
trdd-id: DNFV62OL
title: a button in Herdr that shows the realtime kanban page over the whole window
column: complete
status: archived
created: 2026-12-25T17:00:08+0100
updated: 2026-12-26T21:55:29+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: manager
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-25T17:00:08+0100
---

# a button in Herdr that shows the realtime kanban page over the whole window

Order of the USER, 2026-12-25, verbatim: "wheen you finished all other tasks, send a message to the HERDR SUPERVISOR claude instance, via sendmessage, and ask it how you can create an herder mod that add a button to display the kanban html page full window (replacing everything, and with a close button, to ensure that when closed it will not keep running in background and consuming cpu)."

What the answer has to settle: how a Herdr mod adds a button, how it shows a web page over the whole window, how its close button ends the page so that nothing goes on running, and what a mod may start and stop. The page has one helper on the whole machine, which ends 10 minutes after the page is closed; the skill opens it with a grant for one caller (`POST /open`).

## Acceptance

- [x] the HERDR SUPERVISOR session is asked by message, after all other tasks are done, and its answer stands here
- [x] a button shows the page over the whole window, and its close button ends the page: nothing of it runs or uses the processor afterwards, measured
- [x] the rule of one helper and one page on the machine holds with it

## Notes

- 2026-12-26: the USER moved this up, verbatim: "you must collaborate with the herder-supervisor claude via sendmessage to enable an herdr mod to display the kanban html page". The session that runs in the folder HERDR_SUPERVISOR was asked by message on that day: how a mod adds a button and shows a page over the whole window, whether closing destroys the view, whether it may start a command, and who writes it. Offered on our side: a --json answer of the launcher and a --stop that ends the helper when no page is open.
- 2026-12-26: agreed with the main agent of HERDR_SUPERVISOR, whose user confirmed the order ("a full view modal covering everything that shows the kanban and with a button to edit (must be killed, too heavy to be kept active in background). but the server could not be running, so you must run it if not already online, and kill it afterward", and "the point is to minimize the impact on the system resources and cpu usage"). It owns the mod (mods/kanban-view in the repository emasoft-herdr-setup) and shows the page in a WKWebView over the whole window; this project owns the page, the helper and the launcher. Built here: bin/realtime-kanban with --json and --stop --id, which has a shim with a stable path, and #still in the address, which stops only the pulse of the halos (each card keeps its halo). Measured: the address after 0.24 s, the idle helper at 0.27 % of a core and 84 MB, no process and no run file after --stop. Six new tests of the launcher failed on the old code. The whole chain with the real page is being tried by the other session.
- 2026-12-26, measured by the other session with the real launcher, helper and page: the view opened over Herdr after 0.75 s; in front with 994 cards the helper used 0.13 % of a core and 111 MB, the view with WebKit 0.14 % and about 255 MB; helper and view were gone 3.6 s after the view ended. Looked at here in a WKWebView of its own with 5,537 cards at 1877 and 939 points, light and dark: complete, with both scrollbars. With three fresh cards in view, three halos pulse; with #still none does and each card keeps its halo. The button calls only the stable path, which exists from the next release on.
2026-12-26, 21:45, measured by the Herdr supervisor session with the installed 0.5.0 on a very busy Mac, one run: the answer was yours, and the page was on the screen after 6.4 s. While open the helper took 1 % of a core and 191 MB, the view with WebKit about 1 % and 438 MB. After closing, the helper, the view, the script and WebKit were all gone 2.6 s later. Not tried yet: a click on the button in Herdr and on its Exit button; both run the same script. The other side needs no change of the contract.
2026-12-26, 21:47, told by the Herdr supervisor session: the USER clicked the button in the running Herdr with 0.5.0 and closed the page; the log says shown, ended, stopped, and under a minute later no helper, view or script was left. One helper and one page: the view gets its address from the same helper as the browser, which grants one page at a time; the tests of the answers yours, open and coming in tests/realtime-kanban-open.test.mjs hold it. A second click in Herdr while the page is open was not tried.

## Approval log

- 2026-12-25T17:00:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T21:55:29+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the button works with 0.5.0, clicked by the USER, and nothing stays behind. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
