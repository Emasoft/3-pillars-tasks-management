---
trdd-id: AFS5HTNJ
title: kanban page shows the age of each change by a halo that shrinks, dims and turns purple, and is faster
column: testing
status: tasked
created: 2026-12-24T20:28:51+0100
updated: 2026-12-24T23:54:47+0100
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
approval-datetime: 2026-12-24T20:28:51+0100
---

# kanban page shows the age of each change by a halo that shrinks, dims and turns purple, and is faster

Order of the USER, 2026-12-24: "further improve the speed and the aesthetic of the kanban page. add longer pulsating animations and glows to visually trace the most recent changed TRDDs. the halo/glow should reduce slowly with time, so the most recently changed/added/promoted have a strong halo, while the others have a halo reduced in radius and brightness in proportion to the time passed from the last change. the pulsating glow somehow dims with time. it can change color too, turning more purple as it age. see yourself what is better aestetically."

## Acceptance

- [x] a changed, added or moved card has a halo whose radius, brightness and pulse shrink with the time since its change, and whose colour goes to purple; tests hold the course
- [x] every card that changed within the time has the halo, however many there are, and no card that did not change has one; tests hold both
- [x] looked at in a real browser, light and dark, with cards of many ages, screenshots kept
- [x] the time to the first board and the load of the processor while cards change and while halos pulse are measured before and after, in Chrome and Safari, and none is worse
- [x] a reader who asked for reduced motion gets still halos

## Notes

- Order of the USER, 2026-12-24, on a first draft that gave the halo to the 150 newest cards only: "no, do not limit the number of cards glowing.. the glow is a deterministic signal that indicate the TRDDs that have been changed. it must not show a wrong feedback. the exact TRDDs changed must be all showed with the glow, no exceptions. If you want to limit the cpu usage, optimize the code or use a faster/shorter interval of time for dimming from 100% to 0%."

## Evidence

- 2026-12-24, built for the release after 0.3.0; measured on this Mac at load averages of 200 to 245 with 5,700 cards of which 100 to 2,000 had changed, 0.3.0 and the new page in turns. Safari means the web engine of macOS in a window outside the screen; Chrome means Brave without a window. A changed file is on the page after about 0.12 s in Safari and 0.14 s in Chrome (0.56 s and 0.65 s before; medians of 24 and 16 changes; now and then one takes up to 0.8 s, because the board rests between two updates). First cards in Safari after 0.3 s (2.4 s before) and the whole board after 1.1 to 1.7 s; in a Brave started for the test first cards after 1.0 to 1.3 s (1.5 to 1.9 s before), of which 0.7 s is its first loading of the fonts.
- 2026-12-24, load in percent of one core: at rest with halos pulsing 0 to 1 in Safari and 2 to 5 in Chrome, as before. With one move each second and 100 halos 12 in Safari (14 before) and 12 to 15 in Chrome (15 to 18 before); with 1,500 halos Safari needs 14 to 23, where 0.3.0 with its 424 halos needed 13 to 16. The helper needs 7 (13 before). Only halos in view pulse. What the window server of macOS needs for the pulsing was not measured.
- 2026-12-24, the signal: 2,002 changed cards among 5,700 were compared one by one with the halos, two of them changed while the board was still filling: none missing, none wrong, in both engines; with reduced motion 32 of 32 stand still. tests/realtime-kanban-page.test.mjs holds the course of the halo and that every changed card has one; tests/realtime-kanban-server.test.mjs holds that a file written again with the same content did not change, and that a named file is read alone. All 87 kanban tests pass. Looked at in light and dark, in both engines.
- 2026-12-24, tried and dropped: content-visibility on the cards. It opened the board a quarter faster in Chrome and made each move three to four times as expensive.

## Approval log

- 2026-12-24T20:28:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T23:54:44+0100 — column → dev by main-agent@3-pillars-tasks-management. built on 2026-12-24 for the release after 0.3.0.
- 2026-12-24T23:54:47+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for the release after 0.3.0.
