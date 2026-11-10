---
trdd-id: 6B56F0OZ
title: Clear the 27 baseline type errors
column: dev
status: tasked
created: 2026-11-09T23:15:05+0100
updated: 2026-11-10T03:32:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:05+0100
labels: [kanbangrep, kgrep-p]
---

# Clear the 27 baseline type errors

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P09.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] `npm run typecheck` reports 0 baseline errors and tests/typecheck-baseline.txt is empty (CLAUDE.md: done means every type error fixed)
## Steps
- (1) List the 27 entries by file and cause (scripts/typecheck.mjs names missing sibling modules and implicit any).
  Gate: each entry has a cause and a planned fix on the card.
- (2) Fix them file by file. An import of a module this repo never ported is removed with the dead code that uses it, never stubbed.
  Gate: after each file, typecheck prints `resolved` for its entries and no new error.
- (3) Empty the baseline.
  Gate: `npm run typecheck` exits 0 and npm test passes on Node 22 and 26.

## Approval log

- 2026-11-09T23:15:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-10T02:35:04+0100 — column → dev by main-agent@3-pillars-tasks-management.

## Blocker

2026-11-10 — all 27 baseline errors live in 28 files no entry point reaches (an import-graph walk from the three CLI entries reaches 39 of the 67 files under src/; compiling with exactly the other 28 excluded prints zero errors; all 28 are git-tracked and clean, so a removal is restorable from HEAD; a second independent measurement confirmed six assumptions: tracked+clean, nothing reachable imports them, none in any esbuild input graph, zero tsc errors when excluded, no run-time import outside the set, no test depends on them). What stops it is a recorded decision, not a measurement: TRDD-XZ9YG6EU owns this exact question, is blocked on TRDD-TJ5EON8O (still testing), and its provenance says 'Dead in the bundle is not dead: plan Step 8 and section 5.5 may re-point ai-maestro at the plugin bundle, making exports it uses live again; decide after TRDD-TJ5EON8O and Step 8', with the Done-when box 'B8 decided first for the vendored libraries' unchecked. Deleting the whole vendored authority stack is the largest form of that decision, so it is not taken here while the decision is parked. Two other cards own these files: TRDD-4RA6VW47 audits them and cannot audit what no longer exists, and TRDD-AWA3FMWF owns the three devDependencies (argon2, bcryptjs, fast-json-patch) the deletion would leave unused. Two measurement corrections for whoever executes it: the baseline must be emptied to ZERO BYTES, not given a comment line (scripts/typecheck.mjs:31 splits on newlines and filters only blank lines, so a comment becomes a baseline entry that never matched an error and is reported 'resolved (remove from baseline)' on every run), and emptying the file before deleting the set turns the gate red with '27 NEW error(s)' exit 1, so both edits must land in one commit.
