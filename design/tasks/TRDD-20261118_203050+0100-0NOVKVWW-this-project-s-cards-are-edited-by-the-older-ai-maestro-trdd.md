---
trdd-id: 0NOVKVWW
title: this project's cards are edited by the older ai-maestro trddgrep on PATH whose edit verb does not bump updated
column: backburner
status: tasked
created: 2026-11-18T20:30:50+0100
updated: 2026-11-18T20:30:50+0100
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
approval-datetime: 2026-11-18T20:30:50+0100
---

# this project's cards are edited by the older ai-maestro trddgrep on PATH whose edit verb does not bump updated

## Issue
The `trddgrep` on PATH (`~/.local/bin/trddgrep`) is the ai-maestro launcher: it runs `scripts/trddgrep.mjs` of the install recorded in `~/.local/share/aimaestro/install-root`, an ai-maestro checkout at head e09caaf17 (2026-10-24), not this repository's own `src/scripts/trddgrep.mjs`. This plugin's `edit` bumps `updated:` (`src/lib/trdd-store.ts` `updatedBumpEdits`, called from `src/scripts/trddgrep.mjs` 1582-1583); the ai-maestro copy has no `updatedBumpEdits` at all (grep, 0 hits). So every `edit` this project runs through `scripts_dev/cards-apply-spec.sh` leaves `updated:` unchanged although the card's assertion changed (seen on TRDD-UF83H9QG, 2026-11-18, fixed by hand with `set updated`). It also means this plugin's cards are maintained by another project's older tool, against the owner's order that the plugin be self-contained.
## Task
Point this project's own card tooling (`scripts_dev/cards-apply-spec.sh`, `scripts_dev/mint-cards.sh`) at this repository's trddgrep instead of the PATH one, and record which other write verbs differ between the two copies. Installing this plugin's CLI on PATH in place of ai-maestro's is the USER's call (it changes every project on the machine).
## Acceptance
- [ ] The project's card scripts run this repository's trddgrep, an `edit` through them bumps `updated:`, and the USER has the PATH question.

## Approval log

- 2026-11-18T20:30:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
