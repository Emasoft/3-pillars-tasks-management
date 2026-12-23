---
trdd-id: 6UQZQI53
title: the kanban page shows a TRDD with a damaged header as if it were healthy
column: complete
status: archived
created: 2026-12-23T21:21:27+0100
updated: 2026-12-23T22:11:37+0100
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
approval-datetime: 2026-12-23T21:21:27+0100
parent-trdd: RT5X9GDC
derived: true
derived-kind: eht
---

# the kanban page shows a TRDD with a damaged header as if it were healthy

## Problem

The realtime kanban page reads a TRDD with a small reader of its own (`headerOf` in scripts/realtime-kanban/projects.mjs). Since TRDD-BIARK6KN trddgrep refuses a header with a stray closing line, a lost one or something above it. Run on 2026-12-23: the page takes the first two as they are, with the fields it finds, a stray line hides the column, and only the third has no header. The README of 0.3.0 says that such a TRDD is not on the board; that is true for trddgrep, not for the page.

## Acceptance

- [x] the page shows such a TRDD as damaged, with the reason, or leaves it out as trddgrep does; the choice and its reason stand here
- [x] both use one rule, or a test compares them on the damages of tests/write-verbs-locks.test.mjs
- [x] the README says what each of them does

## Decision

- The page SHOWS such a TRDD, in the lane "No column", with the reason on the card (class `damaged`). Why not hidden, as trddgrep does: on a page that shows cards coming and going, a card that vanishes looks deleted, and the person who has to repair it would not learn of it. Why no column: the column written there may be a line of the text, not of the header.
- One rule: `damageOf` in scripts/realtime-kanban/projects.mjs calls `parseFrontmatter` of bin/lib/card-graph.mjs, the reader trddgrep uses. The page keeps no rule of its own for what is damaged.
- A card seen damaged once is read again before it is shown so: an editor may be halfway through writing it.

## Evidence

- 2026-12-23: the new test in tests/realtime-kanban-server.test.mjs fails without the change (two damaged TRDDs stood in dev, two were absent) and passes with it; the three test files of the page: 69 pass, 0 fail.
- 2026-12-23: the page reads only the first 4 KB of a card. On 5113 real cards that never changed the answer: one is damaged, for the page and for trddgrep alike. A field-like line further down than 4 KB would be missed by the page.
- 2026-12-23: looked at in a real browser (Brave, light and dark): the healthy card in Dev, the three damaged ones under "No column" with their reasons, no script error.

## Approval log

- 2026-12-23T21:21:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T22:11:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the page shows a damaged TRDD with the reason trddgrep gives; test, real cards and a look in the browser are on the card.
