---
trdd-id: J6NRZ9NE
title: check that prrdgrep keeps a rule's created stamp fixed and moves updated with its version
column: complete
status: archived
created: 2026-11-19T13:04:55+0100
updated: 2026-12-20T14:59:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T13:04:55+0100
---

# check that prrdgrep keeps a rule's created stamp fixed and moves updated with its version

## Task
The mods-expert-developer repo card QWOQBLCF asked that prrdgrep lint check the stamp line of every PRRD rule: its date format, that the creation stamp never moves, and that the change stamp moves exactly when the rule's version moves. In this repo the stamps are the `created` and `updated` keys of the metadata block (TRDD-4JWNJQEE). By a worker's reading, not yet checked here: lint checks that each date key is an ISO date on the calendar (src/lib/pillar/prrd-meta.ts lines 111-114), and `set` keeps `created` write-once (lines 162-163). Whether `add`, `edit` and `init --upgrade` keep `created` fixed, and whether `updated` moves whenever a rule's version moves, was not checked. Carried from QWOQBLCF before that card closes.
## Acceptance
- [x] Each prrdgrep write path (add, edit, set, init --upgrade) is run against a scratch PRRD: `created` never changes once written, and `updated` changes whenever the rule's version changes. Each result is recorded on this card with the command and its output.
- [x] Every write path that breaks either property gets its own bugfix card.
- [x] QWOQBLCF also asked for a lint check of these two properties and for a line in rules/prrd-design-rules.md. lint reads one file and no history, so decide what it can check from one file (for example, that `updated` is not earlier than `created`); then add one line to rules/prrd-design-rules.md that says which stamp properties are enforced, and by which verb.

## Approval log

- 2026-11-19T13:04:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T14:59:15+0100 — COMPLETE by main-agent@3-pillars-tasks-management. all three boxes ticked; rules line written, stamps probed live.

## Results

- 2026-11-19 run by a sonnet-worker on scratch PRRDs with this repo build (dist/prrdgrep.mjs, newer than every file under src by mtime), one run per case; report reports_dev/sonnet-worker/20261119_132406+0100-j6n-stamps.md (gitignored).
- add: a new rule gets created equal to updated. But `add silver "Gamma" --meta created:2025-01-01T00:00:00+0100 --meta updated:2019-01-01T00:00:00+0100` is accepted and lint then prints "1 document(s), 3 record(s) — clean".
- set: created is write-once (`set S1.3 created 2026-11-19T13:20:36+0100` on a rule whose created is set exits 2, with the message: metadata key "created" is write-once); set moves updated on every block change unless --no-bump or the key is updated, and never changes the version. Two gaps: `set <id> updated <a date earlier than created>` is accepted, and on a rule with no block `set S1.1 implemented false` writes `{implemented:false, updated:<now>}` with no created.
- edit breaks both properties: `edit S1.3 --expect created:2026-11-19T13:20:36+0100 --replace created:2020-01-01T00:00:00+0100` exits 0 and changes created; edit can also delete either stamp; a text and version change from S1.1 to S1.2 leaves updated unchanged. Cause: runPillarEdit (src/lib/pillar/cli.ts:1101) gives a PRRD only the highest-rule-number hook, and the pre-write gate (src/lib/pillar/edit-guard.ts) checks the stamp format only.
- init --upgrade: adds only the highest-rule-number frontmatter line and leaves rule lines untouched (one fixture, plus one run where the line was present and was kept).
- lint checks only the format and calendar day of each stamp (metaViolations in src/lib/pillar/prrd-meta.ts, called from edit-guard.ts:266). From one file it could also check that updated is not earlier than created, and that a block holding updated also holds created. The two history properties can be enforced only at write time.
- Bugfix cards from these results: TRDD-IU6HDHQY (edit) and TRDD-3TNC3ENS (add and set) and TRDD-3Q3V703P (lint).
- Box 3 decision, by the main agent on 2026-11-19: from one file lint can check only two stamp properties, that updated is not earlier than created and that a block holding updated also holds created; they are TRDD-3Q3V703P. The line in rules/prrd-design-rules.md is written once TRDD-IU6HDHQY, TRDD-3TNC3ENS and TRDD-3Q3V703P land, so that it states what is enforced, not what is planned.
- 2026-12-20 box 3 done. The three bugfix cards (IU6HDHQY, 3TNC3ENS, 3Q3V703P) are complete, so the line in rules/prrd-design-rules.md is written (a Stamps bullet under the metadata block section). Checked live on a scratch PRRD with this branch build: add stamps created equal to updated; edit of created exits 2 'write-once'; set of created exits 2 'write-once'; set of updated to a date earlier than created exits 2; lint reports 'updated is earlier than created' as an error (exit 1) and a block with updated and no created passes lint (exit 0, clean), which is the 3TNC3ENS decision. Taken from the closed cards, not re-run: edit refusing to remove updated or a stamped block, and edit stamping updated on a version raise. Tests reading that rules file: 5 files, 79/79.
