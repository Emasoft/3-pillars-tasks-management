---
trdd-id: 72U6HB6I
title: scripts/publish.py is behind CPV canon 5.32.1, its base is 5.23.2
column: todo
status: tasked
created: 2026-11-29T11:00:49+0100
updated: 2026-11-29T11:00:53+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T11:00:49+0100
---

# scripts/publish.py is behind CPV canon 5.32.1, its base is 5.23.2

## Issue
Found 2026-11-29 for TRDD-I22EFJHJ: scripts/publish.py carries CANON_VERSION 5.23.2 while the canon is 5.32.1. A sonnet-worker diff against the rendered canon found 55 hunks: deliberate ones (Node manifest and bundle bump, package.json version check, tracked-file filter for G2e, push stdout echo, ubs:ignore comments; TRDD-P3A58658, TRDD-4EVVXM2D, TRDD-OHT6VNEM) and canon fixes the file lacks. The file is declared in cpv.pipeline.intentional_divergence, so CPV no longer nudges an upgrade; this card is that reminder.
Canon fixes to port (canon 5.32.1 line ranges): the tag already-at-HEAD check that refuses an unresolved ref (2680-2706, TRDD-4DC84M2T; the plugin treats an unreadable sha as at HEAD, fail-open); the --remote NAME and CPV_PUBLISH_REMOTE support (issue 284; 15-22, 366-452, 829-870, 1431-1457, 2266-2793, 2919-3105, 3126, 3143, 3518-3640, 3801-3830); git and network timeouts (118-165, 343, 809-826, 2979); G2f through _git_tracked_only (1354-1374, 1713); doc and comment updates (2849-2872, 2957, 3562). CANON_VERSION (3698) changes last.

## Acceptance
- [ ] Each canon fix above is ported or recorded as not wanted, with the reason.
- [ ] The deliberate blocks still work: a publish.py --dry-run passes.
- [ ] CANON_VERSION names the canon the file now matches.

## Approval log

- 2026-11-29T11:00:49+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T11:00:53+0100 — column → todo by main-agent@3-pillars-tasks-management. found for TRDD-I22EFJHJ; standalone project, main agent approves.
