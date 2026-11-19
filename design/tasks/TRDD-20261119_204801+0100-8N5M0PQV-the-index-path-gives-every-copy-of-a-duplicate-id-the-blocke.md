---
trdd-id: 8N5M0PQV
title: the index path gives every copy of a duplicate id the blocker refs of all its copies
column: backburner
status: tasked
created: 2026-11-19T20:48:01+0100
updated: 2026-11-19T20:48:01+0100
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
approval-datetime: 2026-11-19T20:48:01+0100
---

# the index path gives every copy of a duplicate id the blocker refs of all its copies

## Issue
Found 2026-11-19 by the TRDD-I9WKZKLN worker (report reports_dev/cheap-worker/i9wk/20261119_204418+0100-report.md, probe files blocked-probe.txt and blocked-probe-noindex.txt). On the INDEX path only, blocker edges are keyed by id: src/lib/pillar/index-open.ts:112 builds each card's blockerRefs as refsBySrc.get(r.id), so every copy of a duplicate id gets the union of all copies' blocker refs. Probe: an archived copy with blocked-by [] showed "blocked by OPEN0001" in show and in why; with --no-index, show printed no blocked-by line. The walk keeps per-file refs.
Not probed: whether next can rank an id differently on the two paths (a same-zone pair where only the losing copy has an open blocker). Also unprobed: roots (trddgrep.mjs:998-1000) may count a same-zone duplicate twice in "holds up N".

## Task
Key the index edges by file, not by id, so each copy carries only its own refs, the way the walk does. Then check next and roots on both paths with the same duplicate pairs.

## Acceptance
- [ ] On a corpus with one id in two copies of different blocked-by, show, why and next give the same answer with and without --no-index, and a test pins it, failing on the code before the fix.

## Approval log

- 2026-11-19T20:48:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
