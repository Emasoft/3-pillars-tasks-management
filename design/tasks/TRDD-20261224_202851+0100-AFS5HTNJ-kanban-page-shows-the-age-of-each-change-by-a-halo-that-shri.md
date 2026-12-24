---
trdd-id: AFS5HTNJ
title: kanban page shows the age of each change by a halo that shrinks, dims and turns purple, and is faster
column: backburner
status: tasked
created: 2026-12-24T20:28:51+0100
updated: 2026-12-24T20:32:47+0100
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

- [ ] a changed, added or moved card has a halo whose radius, brightness and pulse shrink with the time since its change, and whose colour goes to purple; tests hold the course
- [ ] every card that changed within the time has the halo, however many there are, and no card that did not change has one; tests hold both
- [ ] looked at in a real browser, light and dark, with cards of many ages, screenshots kept
- [ ] the time to the first board and the load of the processor while cards change and while halos pulse are measured before and after, in Chrome and Safari, and none is worse
- [ ] a reader who asked for reduced motion gets still halos

## Notes

- Order of the USER, 2026-12-24, on a first draft that gave the halo to the 150 newest cards only: "no, do not limit the number of cards glowing.. the glow is a deterministic signal that indicate the TRDDs that have been changed. it must not show a wrong feedback. the exact TRDDs changed must be all showed with the glow, no exceptions. If you want to limit the cpu usage, optimize the code or use a faster/shorter interval of time for dimming from 100% to 0%."

## Approval log

- 2026-12-24T20:28:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
