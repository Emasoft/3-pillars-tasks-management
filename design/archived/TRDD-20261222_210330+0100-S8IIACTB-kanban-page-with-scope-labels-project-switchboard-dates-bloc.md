---
trdd-id: S8IIACTB
title: kanban page with scope labels, project switchboard, dates, blockers and a card viewer
column: complete
status: archived
created: 2026-12-22T21:03:30+0100
updated: 2026-12-24T20:57:09+0100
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
approval-datetime: 2026-12-22T21:03:30+0100
---

# kanban page with scope labels, project switchboard, dates, blockers and a card viewer

Follows TRDD-RT5X9GDC, which built the page. The owner asked for the changes below on 2026-12-22, after seeing it.

## Owner

- 2026-12-22, verbatim: "great job on the kanban page. just few changes:"
- "make the 3 labels to distinguish LOCAL SCOPE, PROJECT SCOPE and GLOBAL SCOPE (call it global scope instead of USER SCOPE, because otherwise it can be easily misunderstood) visible on each TRDD card."
- "make the project names on top cliccable. when clicked they will show a thin (1 pt) rectangular border around with curved corners, of the same color of the name, and switchable on and off when clicking. this will be a switchboard to filter what projects are shown in the kanban below, and what are not shown. only the selected ones (marked by the border) will be shown. an "all" entry must be added to the list of project names, but when this is clicked, all projects are shown. deselecting one or more projects will automatically deselect the "all" entry."
- "recently updated or moved cards must continue to slightly glow/pulsate for a while."
- "each card must show the date of creation somewhere, and the date of last update/modified/promoted."
- "the blocked column must have a red color background, to indicate urgency. cards blocked must display the id of the blocker (only the first blocker in order of TRDD creation time, in case there are more blockers)"
- "moving the pointer of the mouse over a blocked card will color in red all the blockers TRDD cards blocking that specific card (among the visible ones, if the projects filtering is active)"
- "clicking on a card "view" icon button (an eye symbol, but not an emojii) will open a popup modal frame at the center of the kanban with the same style of the cards, but with all the metadata in the top part and the body in formatted and colored markdown rendering below, with a vertical scrollbar, so I can read the full content of the TRDD card. If the card is updated while it is open in the popup viewer, the text is updated with a nice animation transition showing the text changed with a slightly pulsating glow, persisting for a while exactly like the cards."
- "all text must be selectable and copyable."
- 2026-12-22, later, verbatim: "good, but one correction: - clicking on a blocked card will select it and will show all the blockers cards in red, until it is clicked again to deselect it. multiple cards can be selected, so the cards becoming red because they are blockers will be the union set of all the blockers of the selected blocker cards. all cards can be selected, but except for the blocked cards, the selection will have no effect (for now). Also give the cards a top border of 4pt with the same color of the project name. I also noticed that sometimes a blocker is a whole project. in this case, all cards of that project should become red. Also make the red of the blocker column a slightly less saturated red. And add tooltips to explain each element on mouseover."
- Read as: the click replaces the coloring under the pointer. A whole project is a blocker written as an issue of its repository (gh:owner/repo#n), the repository, or the project name; the repository is read from the Git remote of the project, because folder and repository names differ.
- 2026-12-22, later, verbatim: "make so that clicking on All will show all projects, but clicking on All when all projects are already selected will deselect all projects instead, leaving the kanban empty. so the user can slowly add only the projects he is interested in." The page did this already; clicked through on the running page: 5,745 cards, All gives 0, one project 65, two 239, All 5,745, All again 0.
- 2026-12-22, later, verbatim: "also make the frequency of update lower, because the kanban page is consuming too much cpu time. make the updates atomic and add a 0.3 seconds pause between them (but evaluate the value yourself)."
- 2026-12-22, later, verbatim: "do not forget to update the CLAUDE.md with the working of the kanban page skill." (typed: "don't forget")

## Wire contract

- Changes the page events of TRDD-RT5X9GDC. A card is {k, id, scope, column, title, taskType, created, updated, changed, blockers, project:{key, name}}. scope is project, local or global. created and updated are the header dates in ms since 1970, 0 when missing (created then comes from the file name). changed is the time the file last changed, in ms. blockers is the list of blocked-by: an 8-character upper-case id for a card, else the text as written (gh:owner/repo#12, decision:user), at most 50 of 200 characters.
- The global cards are one project named Global, read from the plugin's user root (PILLARS_USER_DESIGN_DIR or ~/.claude/3-pillars/design) and the janitor's design folder. It has no session, so it is in the cards and not in instances; it is there while the helper runs.
- GET /card?k=<k, encoded>, with the page cookie: 200 {v:1, card, file, meta:[[name, value]], body}. file is folder and name, such as tasks/TRDD-....md; meta is every header field in file order, the value as text; body is the Markdown below the header; a file over 2 MiB is cut there and cut:true is set. 404 when the card is gone. A changed file raises a cards event with a new changed, also when no other field moved, so an open viewer knows when to ask again.
- The page stays read only towards the cards: no request of it changes anything.

## Acceptance

- [x] each request of the owner above works on the real board in a browser, light and dark, with a screenshot of each
- [x] text of cards, header and viewer can be selected and copied, also while a card glows
- Evidence, 2026-12-22, headless Brave on the real board of 5,735 cards, light and dark, no page error: three scope labels (117 local, 5,601 project, 17 global); one project off leaves 4,605 cards and turns All off; two on give 727; 13 blocked cards name a blocker; pointing at one turned KBT7IQCT red; an edited open card showed its new words glowing after 189 ms in light. The dark run of that edit used a line already there and proved nothing, so the dark case rests on the 5,700-card fixture (v2-dark-viewer-changed.png). Text copied from a card and with a glowing card present. Screenshots real2-*.png in reports_dev/kanban-live/screenshots. Not tried: Safari, Firefox, a screen reader.
- [x] clicking cards selects them, and the blockers of all selected blocked cards are red, a whole project included, until they are clicked again
- [x] cards have a 4pt top border in the color of their project, the Blocked column is less saturated, and each element of the page explains itself in a tooltip
- Evidence for the corrections, 2026-12-22, headless Brave on the real board of 5,740 cards, light and dark, no page error: one selected card turned 1 blocker red; a second one, blocked by a repository issue, added the 1,292 cards of that project; deselecting and Escape cleared them; a plain card selects with no effect; Space works; dragging over a text selects it and is no click. 20 kinds of element showed a tooltip inside the window. The 4pt border has the color of the name (5 CSS px as drawn). Of the 9 blockers that name a repository, 3 resolve and 6 name ai-maestro, which had no running session. A bug found on the way: a project was not found by its name, because an iterator was walked twice; a test covers it.
- [x] the CPU use of the page is measured in the engine of Safari, at rest and under changes, before and after, and is clearly lower; one update is finished before the next starts, with a pause chosen from the measurements
- [x] CLAUDE.md says how the kanban page and its skill work
- Evidence for the CPU use, 2026-12-23, about 5,750 cards, 5 edits a second of demo cards, old page against new, 20 s samples on a machine at load 100 to 250: the page process in the WebKit test build of Playwright 71 to 83% before, 10 to 13% after; in Brave 38 to 43% before, 28 to 29% after; the helper 3 to 4% before, about 1% after. At rest the WebKit page used 0 to 4% in both. The owner uses Safari; the real Safari was not measured under changes, because its tab was in the background. Cause: four layers on each card, which WebKit walks at every change; the pause alone gave 81 to 59%. Pause: 0 s gave 14 to 15%, 0.3 s after landing 9 to 12%, 1.3 s 5 to 7%; 0.3 s was kept, as asked, because 1.3 s makes the page feel late for a small gain. A glide lands on its place in 0.67 s with no jump in both engines.
- Evidence on the installed release 0.3.0, 2026-12-24, headless Brave, light, a scratch board of 44 cards in three projects: the three scope labels, one project switched off and All back on, the border of a switch that is on, dates, a blocked card that names its blocker, the blocker red after a click and plain after a second one, the tooltip of the eye, the open card with its header fields and text. The CPU use and the glowing words of an open card were not measured again; the released files are the ones they were measured on, apart from later fixes.

## Approval log

- 2026-12-22T21:03:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-22T21:04:38+0100 — column → dev. owner request, built now, before the release.
- 2026-12-22T21:49:33+0100 — column → testing. works on the real board; waits for the release.
- 2026-12-22T22:33:23+0100 — column → dev. corrections of the owner, before the release.
- 2026-12-22T22:54:00+0100 — column → testing. corrections work on the real board; waits for the release.
- 2026-12-22T23:25:57+0100 — column → dev. CPU use and CLAUDE.md, asked by the owner.
- 2026-12-23T00:46:42+0100 — column → testing. CPU use cut and CLAUDE.md written; waits for the release.
- 2026-12-24T20:57:05+0100 — column → ai_review. Tried again by the main agent on the installed release.
- 2026-12-24T20:57:09+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0 and tried on the installed copy.
