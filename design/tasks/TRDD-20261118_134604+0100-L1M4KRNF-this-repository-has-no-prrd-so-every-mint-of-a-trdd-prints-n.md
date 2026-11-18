---
trdd-id: L1M4KRNF
title: This repository has no PRRD so every mint of a TRDD prints no project-id
column: backburner
status: tasked
created: 2026-11-18T13:46:04+0100
updated: 2026-11-18T13:46:04+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:46:04+0100
---

# This repository has no PRRD so every mint of a TRDD prints no project-id

## Issue

Seen by the main session on 2026-11-18. The folder `design/requirements/` does not exist in this repository (a listing of `design/` by the main session shows `archived`, `proposals`, `specs`, `tasks`). Each `trddgrep new` therefore prints `trddgrep: no project-id: <root>/design/requirements/PRRD.md is unreadable or absent` (counted by the main session in the mint logs of the batches w, x, y and z of this day: 2, 3, 1 and 2 lines) and the TRDD is minted with no `project-id:`. The installed `prrdgrep` (`~/.local/bin/prrdgrep`; its help, 45 lines, was read whole) has no `init` verb. The build of this repository (`dist/prrdgrep.mjs`; help lines 42 to 52 read) has `prrdgrep init [--scope project|local|user]`, which creates `requirements/PRRD.md` with no rules and prints the project-id it derives from the folder name.

The USER's directive of 2026-11-03, quoted on TRDD-H4MWHRP0, tells agents to run `prrdgrep init --scope project` where no PRRD exists. TRDD-H4MWHRP0 is about the rule texts and is blocked on work outside this repository, so the missing PRRD of this repository has this TRDD of its own.

Not established: which build the installed `trddgrep` runs; what a project-id in the PRRD changes for the TRDDs that carry no `project-id:` (the findings of validate, and what `new` then stamps or derives); whether the derived id equals `3-pillars-tasks-management`, which the scripts of the main session pass as `main-agent@3-pillars-tasks-management`.

## Task

1. Read `~/.local/bin/trddgrep` whole and say which build it runs.
2. Read the lines that use `project-id` in `src/lib/trdd-store.ts`, `trdd-vocabulary.ts`, `trdd-doctor.ts`, `trdd-graph.ts` and `trdd-create.ts`, and say what changes for the existing TRDDs and for `new`.
3. Run `node dist/prrdgrep.mjs init --scope project` alone, with no other writer active. Check the printed project-id; that `git check-ignore design/requirements/PRRD.md` prints nothing; and validate against the baseline of 18 rows, which is re-taken on purpose if the rows move, with the reason recorded here.
4. Commit `design/requirements/PRRD.md` alone, by name.

## Acceptance

- [ ] `design/requirements/PRRD.md` exists with no rules and is tracked.
- [ ] A mint prints no line with `no project-id`.
- [ ] The validate rows after it are the baseline, or a new baseline is recorded with its reason.

## Approval log

- 2026-11-18T13:46:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
