---
trdd-id: XMSRU7BZ
title: the APPROVAL-NO-TOKEN lint asks for a token no tool of this plugin can mint and names the ai-maestro server
column: dev
status: tasked
created: 2026-11-19T00:01:29+0100
updated: 2026-11-19T21:09:01+0100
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
approval-datetime: 2026-11-19T00:01:29+0100
---

# the APPROVAL-NO-TOKEN lint asks for a token no tool of this plugin can mint and names the ai-maestro server

## Issue
Read by the main session 2026-11-19 in the TRDD-CEZSHEZI diff: `src/lib/trdd-doctor.ts` near line 1587 flags a card that records an approval without `approval-token:`/`mandate-token:`, and tells the reader to "mint the token at the server (GFX57106 round-trip on the live MANAGER)". The server and the MANAGER are ai-maestro; after TRDD-CEZSHEZI no verb of this plugin writes an `approval-token:`, and the message also names a `verify()` this plugin does not ship. So a standalone install gets a finding it can never clear. `dist/trddgrep.mjs` still holds 9 lines naming MANAGER or ai-maestro (count, 2026-11-19), not classified.
## Task
Decide with the USER whether a standalone corpus needs approval tokens at all; then either drop the lint (or limit it to corpora that declare a token issuer) or reword it to a repair this plugin can perform. Classify the 9 remaining MANAGER or ai-maestro lines of the bundle.
## Acceptance
- [ ] No lint message tells a standalone user to use a server, a role or a function of another product.

## Approval log

- 2026-11-19T00:01:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:09:01+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. interim reword chosen by the main agent (see ## Plan); dispatched to fast-worker haiku high in worktree w-XMSRU7BZ
- 2026-11-19T21:09:01+0100 — column → plan by main-agent@3-pillars-tasks-management. interim reword chosen by the main agent (see ## Plan); dispatched to fast-worker haiku high in worktree w-XMSRU7BZ
- 2026-11-19T21:09:01+0100 — column → dispatch by main-agent@3-pillars-tasks-management. interim reword chosen by the main agent (see ## Plan); dispatched to fast-worker haiku high in worktree w-XMSRU7BZ
- 2026-11-19T21:09:01+0100 — column → dev by main-agent@3-pillars-tasks-management. interim reword chosen by the main agent (see ## Plan); dispatched to fast-worker haiku high in worktree w-XMSRU7BZ

## Plan (2026-11-19)

Main agent ~21:20. INTERIM choice by the main agent, not the USER decision the Task asks for: whether a standalone corpus needs approval tokens at all stays open for the USER, and TRDD-BKF4CA49 P5 is planned to replace this lint. Measured: lint --rule APPROVAL-NO-TOKEN gives 0 findings on this corpus (466 cards); the code fires only for floor > none, non-terminal, non-archived cards. Worker (haiku high) in worktree w-XMSRU7BZ: 1. reword both messages at src/lib/trdd-doctor.ts ~1597-1599 so they name no server, no MANAGER, no GFX57106 and no verify(): say this plugin mints no tokens, the approval rests on the card text, and name the repair this plugin can do (the approval round-trip in proposals; confirm with the approval-judge elsewhere); WHY comment; 2. a test that a card at floor manager, approved, no token, gets a message without those words, failing before the fix; 3. classify the 9 MANAGER or ai-maestro lines of dist/trddgrep.mjs (report only, no edit); 4. build in the worktree, run the test files alone.
