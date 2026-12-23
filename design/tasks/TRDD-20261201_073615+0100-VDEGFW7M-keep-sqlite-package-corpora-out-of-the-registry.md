---
trdd-id: VDEGFW7M
title: Keep SQLite package corpora out of the registry
column: backburner
status: tasked
created: 2026-12-01T07:36:15+0100
updated: 2026-12-01T08:51:15+0100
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
approval-datetime: 2026-12-01T07:36:15+0100
relevant-rules: [2.1]
---

# Keep SQLite package corpora out of the registry

## Task

Track https://github.com/Emasoft/3-pillars-tasks-management/issues/40. The packaged SQLite fixture creates a temporary corpus and sets the child temp root to a sibling directory. Investigate and prevent temporary package corpora from entering the registry while preserving standalone use (PRRD G2.1) and test HOME isolation. The historical producer of the live entries is unverified; a fixture-local result cannot identify it. Keep registry retention and pruning separate; missing notices already have a transition-only test.

## Acceptance

- [x] Use isolated data to distinguish the temp-root configurations without changing HOME or the corpus under test.
- [ ] Verify the package test can exercise its existing SQLite behavior without registering the fixture corpus. Retain its fake HOME and keep the live registry untouched.
- [ ] Record separately whether there is evidence of a historical producer. Do not close the live report on fixture coverage alone.

## Approval log

- 2026-12-01T07:36:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
