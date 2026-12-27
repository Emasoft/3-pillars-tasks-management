---
trdd-id: AFS5HTNJ
title: kanban page shows the age of each change by a halo that shrinks, dims and turns purple, and is faster
column: backburner
status: tasked
created: 2026-12-24T20:28:51+0100
updated: 2026-12-27T13:42:41+0100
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
- [ ] the time to the first board and the load of the processor while cards change and while halos pulse are measured before and after, in Chrome and Safari, and none is worse
- [x] a reader who asked for reduced motion gets still halos

## Notes

- Order of the USER, 2026-12-24, on a first draft that gave the halo to the 150 newest cards only: "no, do not limit the number of cards glowing.. the glow is a deterministic signal that indicate the TRDDs that have been changed. it must not show a wrong feedback. the exact TRDDs changed must be all showed with the glow, no exceptions. If you want to limit the cpu usage, optimize the code or use a faster/shorter interval of time for dimming from 100% to 0%."
- 2026-12-25: the review of pull request 72 found that an event of the folder watch without a file name was ignored since the helper reads named files alone. Every file is looked at then; held by a test that fails without it.
2026-12-27: the last box waits for a quiet machine. The load average was 274 on 14 processors and the main disk was nearly full, so no reading of the load would be worth anything.

## Evidence

- 2026-12-24, NOT VALID, replaced by a comparison of 2026-12-25: the first figures for the speed. They mixed builds: the first cards of Chrome before the change were read on an earlier state of the new page and not on 0.3.0, and the delays before the drawing of the first screen was changed.
- 2026-12-24, load in percent of one core, three readings of each version in turns on the final page code with 5,700 cards, 100 of them changed; a bug scan of the main agent ran beside the first ones. Chrome at rest, page process and graphics process: 2+3, 5+4 and 3+4 (3+3, 2+3 and 3+3 before); with one move each second 12+6, 15+6 and 13+6 (15+6, 15+6 and 18+6 before). The helper at rest 1, 1 and 2 (1, 1 and 1 before), with the moves 7, 7 and 8 (13, 14 and 13 before). So at rest the sum of the new page reads 5, 9 and 7 against 6, 5 and 6: possibly a little more, and too few readings to decide it. NOT VALID: the first figures for Safari, read once for each version and on an earlier build, also those with 1,500 halos. Only halos in view pulse. What the window server of macOS needs for the pulsing was not measured.
- 2026-12-24, the signal: 2,002 changed cards among 5,700 were compared one by one with the halos, two of them changed while the board was still filling: none missing, none wrong, in both engines; with reduced motion 32 of 32 stand still. tests/realtime-kanban-page.test.mjs holds the course of the halo and that every changed card has one; tests/realtime-kanban-server.test.mjs holds that a file written again with the same content did not change, and that a named file is read alone. All 87 kanban tests pass. Looked at in light and dark, in both engines.
- 2026-12-24, tried and dropped: content-visibility on the cards. It opened the board a quarter faster in Chrome and made each move three to four times as expensive.
- 2026-12-25, load on the final page code (78fdac6) against 0.3.0, in turns, 5,700 cards, percent of one core, page process + graphics process. Chrome, 100 recent cards, six readings each: at rest 5, 6, 6, 7, 5, 6 against 5, 5, 6, 5, 5, 5; one move each second 21, 21, 19, 20, 20, 18 against 19, 21, 23, 22, 22, 22; the helper 6 to 8 against 12 to 14. Safari's engine, 100 recent cards, three each: at rest 0 to 1 against 0; moves 9+6, 16+7, 8+2 against 14+3, 15+4, 13+1.
- 2026-12-25, the same in Safari's engine with 1,500 recent cards, seven readings each: moves 13+2, 12+2, 23+11, 23+11, 18+10, 13+9, 14+3 against 14+2, 16+6, 14+2, 14+2, 14+2, 15+7, 16+7. Here the new page costs more, about 5 points of one core on average (23.4 against 18.7), while cards move. The new page shows 1,500 halos there, 0.3.0 shows 424. Both versions read either about 2 or about 6 to 14 for the graphics process; a likely reason is whether the window of the measurement was in view, which was not recorded.
- 2026-12-25, tried and dropped: a halo out of view drawn as a plain shadow of its card, without an element and a layer of its own. Four readings in turns with 1,500 recent cards: 18+14, 10+9, 23+13, 13+14 against 22+12, 13+11, 13+9, 12+2 without the change, so it does not help, and the number of halos out of view is not the cause. The last acceptance box stays open for Safari.
- 2026-12-25, correction: the line on 1,500 recent cards first gave six readings of each version and a difference of 6 to 7 points. A seventh pair had been measured and was left out by mistake. With all seven the difference is about 5 points.

## Approval log

- 2026-12-24T20:28:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T23:54:44+0100 — column → dev by main-agent@3-pillars-tasks-management. built on 2026-12-24 for the release after 0.3.0.
- 2026-12-24T23:54:47+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for the release after 0.3.0.
- 2026-12-27T13:42:41+0100 — column → backburner by main-agent@3-pillars-tasks-management. built and released; only the comparison of speed in Chrome and Safari is left, and it needs a quiet machine (load below about 15 on 14 processors).
