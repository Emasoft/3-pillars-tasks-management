---
trdd-id: T2D3IT36
title: lint with an id may drop a cross-card finding whose rule is not in CROSS_CARD_RULES
column: dev
status: tasked
created: 2026-11-29T09:29:42+0100
updated: 2026-11-29T09:38:58+0100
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
approval-datetime: 2026-11-29T09:29:42+0100
---

# lint with an id may drop a cross-card finding whose rule is not in CROSS_CARD_RULES

## Issue
Review of 4ae3656 (TRDD-A7S8L4AD). findingsOfCard in src/lib/trdd-doctor.ts keeps a finding filed under another card only when its rule is in CROSS_CARD_RULES (DANGLING-REF, BLOCKER-UNRESOLVED, BLOCKER-RELEASED, ORDER-NPT-VIOLATED, PROJECT-CITES-LOCAL) or starts with GRAPH-. A finding of any other rule, filed under card X and naming the linted id in its message, is dropped and not counted, so lint with an id can exit 0 while the corpus holds an error about that card. Whether such a rule exists today is not checked yet.

Smaller points from the same review: lint with an id walks the corpus twice (lintCorpus, then loadCorpus); findingsOfCard builds its RegExp from an unescaped id, safe today only because the caller checks the id first; the clean line echoes the id as typed instead of the uppercase id; an odd id (empty, TRDD- alone, a file name) is untested; the PROJECT-CITES-LOCAL and ID-DUPLICATE paths have no test.

Checked by the main agent: lintCorpus reads only loadCorpus(designDir), the same single corpus root, so plain lint and lint with an id see the same cards.

## Acceptance
- [x] Every lint rule whose finding names a second card is listed, or a structured related-ids field on Finding replaces the message match.
- [x] A test fails when a new rule of that kind is added without being covered.
- [x] lint with an id walks the corpus once.
- [x] findingsOfCard escapes the id or checks its shape.
- [x] The clean line prints the uppercase id.
- [x] Tests cover an odd id, PROJECT-CITES-LOCAL and ID-DUPLICATE.

## Approval log

- 2026-11-29T09:29:42+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:29:47+0100 — column → todo by main-agent@3-pillars-tasks-management. found by the review of 4ae3656; standalone project, main agent approves.
- 2026-11-29T09:32:02+0100 — column → dev by main-agent@3-pillars-tasks-management. pulled from todo; a missing rule was measured.

## Notes

2026-11-29 main agent: measured gap: DERIVED-FLAG-MISSING (src/lib/trdd-doctor.ts:1599) names the parent in its message and is not in CROSS_CARD_RULES, so lint of the parent drops it. The rest of the sweep was a quicksilver triage plus three reads; the full list is box 1.
