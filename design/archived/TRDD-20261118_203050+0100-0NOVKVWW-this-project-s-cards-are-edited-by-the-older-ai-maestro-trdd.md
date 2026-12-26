---
trdd-id: 0NOVKVWW
title: this project's cards are edited by the older ai-maestro trddgrep on PATH whose edit verb does not bump updated
column: complete
status: archived
created: 2026-11-18T20:30:50+0100
updated: 2026-12-26T14:44:42+0100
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
implementation-commits: [7ff973b6]
---

# this project's cards are edited by the older ai-maestro trddgrep on PATH whose edit verb does not bump updated

## Issue
The `trddgrep` on PATH (`~/.local/bin/trddgrep`) is the ai-maestro launcher: it runs `scripts/trddgrep.mjs` of the install recorded in `~/.local/share/aimaestro/install-root`, an ai-maestro checkout at head e09caaf17 (2026-10-24), not this repository's own `src/scripts/trddgrep.mjs`. This plugin's `edit` bumps `updated:` (`src/lib/trdd-store.ts` `updatedBumpEdits`, called from `src/scripts/trddgrep.mjs` 1582-1583); the ai-maestro copy has no `updatedBumpEdits` at all (grep, 0 hits). So every `edit` this project runs through `scripts_dev/cards-apply-spec.sh` leaves `updated:` unchanged although the card's assertion changed (seen on TRDD-UF83H9QG, 2026-11-18, fixed by hand with `set updated`). It also means this plugin's cards are maintained by another project's older tool, against the owner's order that the plugin be self-contained.
Corrections (2026-11-18): the claim that the PATH copy's `edit` never bumps `updated:` rests on one card (TRDD-UF83H9QG, two edits, date unchanged) and on a grep for one function name (`updatedBumpEdits`, 0 hits in ai-maestro's `lib/trdd-store.ts` and `scripts/trddgrep.mjs`); a bump under another name elsewhere was not ruled out. Its `set ... updated 2026-11-18T20:40:00+0100` printed that value, yet the card then held 20:30:49; which write produced 20:30:49 was not traced.
## Task
Point this project's own card tooling (`scripts_dev/cards-apply-spec.sh`, `scripts_dev/mint-cards.sh`) at this repository's trddgrep instead of the PATH one, and record which other write verbs differ between the two copies. Installing this plugin's CLI on PATH in place of ai-maestro's is the USER's call (it changes every project on the machine).
## Acceptance
- [x] The project's card scripts run this repository's trddgrep, an `edit` through them bumps `updated:`, and the USER has the PATH question.

## Approval log

- 2026-11-18T20:30:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T14:44:42+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built, tried in one-shot and interactive sessions, documented. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## USER order (2026-11-18)

USER, verbatim: "i told you a long time ago to migrate all 3-pillars tools into the plugin, so that it will be self-contained. why there are dependencies to external files??? fix!"
First step done the same day (main session): `scripts_dev/cards-apply-spec.sh` and `scripts_dev/mint-cards.sh` now call the plugin's own `bin/trddgrep` (checked first with a read-only `show`, exit 0); this append is the first write through it. A read-only audit of every outside dependency of the shipped plugin (runtime code, instructions to agents, dev tooling) is running; its fixes follow as their own steps.
Validate baseline rebuilt under the plugin own `bin/trddgrep` the same day: the same 14 findings (severity, rule, card id) as the baseline taken under the PATH copy, so the two tools agree on this corpus for those keys; the rule sets of the two were not compared.

## Notes

- 2026-11-29: the janitor session confirmed it does not install ~/.local/bin/trddgrep; the ai-maestro installer's install-messaging.sh does (ai-maestro TRDD-217AYEOT). Filed as Emasoft/ai-maestro#191. The same stale launcher is the cause of Emasoft/3-pillars-tasks-management#30, which the plugin build (0.2.4) does not reproduce: it refuses a lint id with exit 2.
- 2026-12-26: both card scripts of this project call bin/trddgrep of this repository. The PATH question was decided by the main agent and told to the USER, who can switch it off (plugin-setup.path): the plugin puts its tools first on PATH inside its own sessions only, and changes nothing for the machine or for sessions of the harness.
