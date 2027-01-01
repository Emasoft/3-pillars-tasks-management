---
trdd-id: 5XMB0D22
title: a session without a hint does not reach for the tools of the 3 pillars
column: backburner
status: tasked
created: 2026-12-26T17:06:40+0100
updated: 2026-12-27T09:33:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T17:06:40+0100
---

# a session without a hint does not reach for the tools of the 3 pillars

Corrects TRDD-W2NFHTI3, TRDD-DZV0C9IG and TRDD-FIHV2N9L, which the main agent closed too early on 2026-12-26 and which cannot be changed any more.

The probe of TRDD-W2NFHTI3 told the session to look in the skills it has, so its ten of ten says nothing about a session that is told nothing. Repeated on the same day with one plain request for each of ten sessions, no hint and no rules: one session of ten opened the skill, and four used git, find, rg or ls and never named one of the four tools. The decision of TRDD-DZV0C9IG, no rule that is always loaded, rested on the first probe and is open again.

Also open: kanbangrep --all says that a project gets on the list when a tool of the 3 pillars runs in it (TRDD-OKISKPC7). Only trddgrep puts it there. TRDD-FIHV2N9L asked that all three rules name kanbangrep; only the kanban rule does, the other two name the skill. Its step 4, to tell the janitor session which rule texts changed, was not done: TRDD-53GAE0MO says that this is for the USER to decide.

## Acceptance

- [ ] ten plain requests without a hint, each in a session of its own with the rules as they are installed, reach the right tool at least nine times of ten, in two runs
- [ ] whether a rule for the tools is needed is decided by that measure, against its length
- [ ] the message of kanbangrep names the tool that registers a project, held by a test

## Notes

2026-12-26, measured with sessions of a small model that could really run the tools: ten plain requests, each in a session and a copy of the project of its own; the number is how many reached the right tool. Without the three rules 6 and 6. With the rules of 0.5.0 4, 5 and 5; with the pointer to the skill added 4 and 6. With the rules loaded no session opened the skill, so the pointer of TRDD-FIHV2N9L does nothing. With a table of nine lines at the top of the kanban rule, from what is asked to the command, 9 and 10.
The first run of each of the first three kinds (6, 4 and 4) had a list of permissions that refused the full paths of the tools; a refused call still counted as reached. The requests were known when the table was written, and two of its example words, password and retry, stand in the requests. Before the table is taken over it is tried with ten other requests.
2026-12-26, limits of these numbers: the model was Haiku throughout. Before the last three runs (rules 5, table 9 and 10) request 6 was replaced, because its bug was already on the list of the project, and a bare trddgrep counted for request 2; so only those three were measured alike. Several lines of the table nearly repeat a request, far more than the two words named above. The ten new requests are to be written without a look at the table, for every variant, and once with the model that the sessions of the USER run on.
2026-12-26, a correction to TRDD-W2NFHTI3: its session had about twenty skills built into Claude Code beside those of this plugin, not none of another one.
2026-12-26, a second set: ten requests written by a session that knew only what the four programs are for. The rules of 0.5.0 reached the right tool in 6 of 10 (one run, Haiku). The table was rewritten after the main agent had read these requests, so they cannot judge it either. The table stays as it is in reports_dev/tool-probe/table2.md; the next set is not read before the run. The run was stopped, because it slowed the tests of the release.
2026-12-26, two unseen sets of ten requests, one run each, Haiku, table2.md unchanged since before the sets were made: rules of 0.5.0 5 and 7 of 10, with the table 7 and 8. The mark of the first box, nine of ten in two runs, is missed, and single runs of ten do not show a sure gain. The scorer now also counts kanbangrep without --all for a request about this project, so these numbers do not compare with the earlier ones; the 9 and 10 belong to another text of the table and to requests that were known.
2026-12-26, where it fails: all five misses with the table are questions about a rule or a spec that the session answered with grep in design/. All twelve requests about tasks reached the tool, among them the six that change something; with the rules alone one change (one task waits for another) did not. So the table is not added on these numbers. The next idea to try is a hint at the moment itself: the mod that already looks at each call says once which tool answers, when a session searches or reads design/ directly. A changed table or a hint needs a new unseen set, and one round with the model of the USER's sessions.
2026-12-26, the five missed sessions read whole: each searched the files with grep or cat, design/ among them, and none opened git history alone. Four answers were right all the same, because the small project holds nothing on the subject; one said that the PRRD does not seem to exist, though it does, so searching by hand did mislead once. For comparison, the rules alone reached the tool in ten of the twelve requests about tasks, the table in twelve. The score counts a call of the tool: of the six requests for a change, three ended in a change with the rules and four with the table, and the others named tasks that the small project does not have. The pointer to the skill is out of the three rules again.
2026-12-27: the hint is built (fcc11221). Ten live sessions of the expert: the line arrived in 5 of 5 that logged it, the model named or tried the tool in 4 of 10, all 4 were refused by the permission check, none ended with the tool. A line for one zone was followed in 3 of 3 sessions, one for all zones in 1 of 5. Next: when a call names the whole folder, name the zone of its hits; then ten new unseen requests, with the tools allowed, in one round on the model of the USER.
2026-12-27, the hint measured with its switch as the only difference, twenty new unseen requests, tools allowed, a stricter count (help and listings do not count). Right tool without and with the hint: Haiku 5 and 7 of 10, Haiku 7 and 7, Opus 7 and 8; together 19 and 22 of 30, which is within chance. Whether the line arrived cannot be read from these records. With the hint, 17 of 18 requests about tasks or all projects reached the tool, without it 16; adding a rule reached it in all six sessions. All but one of the other misses are questions about a rule or a spec on which the small project holds nothing: four such sessions read whole answered rightly that nothing is written. Their first search finds nothing, so there is no hit that a hint could go with. More runs on this project cannot show a gain; a next one needs a project that holds the answers. The mark of nine in ten, twice, is not reached.

## Approval log

- 2026-12-26T17:06:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
