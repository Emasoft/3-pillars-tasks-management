---
trdd-id: 3Q3V703P
title: prrdgrep lint reports clean a rule whose two stamps cannot both be true
column: blocked
status: tasked
created: 2026-11-19T13:37:32+0100
updated: 2026-12-04T21:04:58+0100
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
approval-datetime: 2026-11-19T13:37:32+0100
blocked-by: [3TNC3ENS]
pre-block-column: dev
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null); f=$(find "$root/design" -type f -name "*-3TNC3ENS-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "^column:" "$f"; fi'
blocker-holds-if: not-match:^column:\s*(complete|completed|published|live|superseded)$
---

# prrdgrep lint reports clean a rule whose two stamps cannot both be true

## Issue
Found by the spike TRDD-J6NRZ9NE on 2026-11-19 (scratch PRRD, this repo build dist/prrdgrep.mjs). lint checks only the format and calendar day of each stamp (metaViolations in src/lib/pillar/prrd-meta.ts, called from src/lib/pillar/edit-guard.ts about line 266). After `prrdgrep add silver "Gamma" --meta created:2025-01-01T00:00:00+0100 --meta updated:2019-01-01T00:00:00+0100`, lint prints "1 document(s), 3 record(s) — clean". After `set` on a rule with no block, the block holds updated and no created, and lint stays clean. lint sees one file and no history, so these two are the only stamp properties it can check (decision recorded on TRDD-J6NRZ9NE).

## Task
Make lint report a rule whose metadata block has updated earlier than created, and a block that holds updated without created, unless TRDD-3TNC3ENS records that set may write that shape.

## Acceptance
- [x] lint reports a block whose updated is earlier than its created, both parsed with their offsets.
- [ ] lint reports a block holding updated without created, or this card quotes the decision of TRDD-3TNC3ENS that allows it.
- [ ] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T13:37:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T15:49:02+0100 — column → dev by main-agent@3-pillars-tasks-management. fix dispatched
- 2026-11-19T19:50:36+0100 — column → blocked by main-agent@3-pillars-tasks-management. box 1 met by 7dd9d41; the rest waits for USER question D1 on TRDD-4JWNJQEE
- 2026-12-04T09:45:07+0100 — column → dev by main-agent@3-pillars-tasks-management. blocker TRDD-4JWNJQEE is complete; restored to pre-block-column Cleared blocked-by (all blockers terminal).
- 2026-12-04T21:03:31+0100 — column → blocked by main-agent@3-pillars-tasks-management. box 2 depends on the TRDD-3TNC3ENS box 2 decision, which is a pending USER decision; box 1 re-verified live 2026-12-04

## Results (2026-11-19)

Main agent ~20:05: Box 1 MET by 7dd9d41 (TRDD-7XT3GB1Y): metaViolations flags updated earlier than created, compared as instants, and lint and validate call it; test tests/prrd-meta-block.test.mjs:164. Box 2 WAITS for the decision of TRDD-3TNC3ENS box 2, which waits for USER question D1 of TRDD-4JWNJQEE. Box 3 is met for box 1's case.
2026-12-04T22:30:00+0100 — Re-measured on the CURRENT bundle in a scratch PRRD (temp git dir, prrdgrep init). Box 1 VERIFIED still met: `add silver "Delta" --meta created:2025-01-01T00:00:00+0100 --meta updated:2019-01-01T00:00:00+0100` is refused before writing ('BLOCKED ... line 25: metadata key "updated" is earlier than "created"'), and a HAND-WRITTEN rule carrying the same impossible pair makes `lint` report 'ERROR PRRD.md:25 metadata key "updated" is earlier than "created"' with '1 finding(s)'. So both the add refusal and the lint check stand. Box 2 waits for the same decision as TRDD-3TNC3ENS box 2 (what set writes on a block with no created), which is asked of the USER and unanswered, so this card is parked on that decision rather than guessed.
