---
trdd-id: L1M4KRNF
title: This repository has no PRRD so every mint of a TRDD prints no project-id
column: complete
status: archived
created: 2026-11-18T13:46:04+0100
updated: 2026-11-18T14:05:02+0100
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

- [x] `design/requirements/PRRD.md` exists with no rules and is tracked.
- [x] A mint prints no line with `no project-id`.
- [x] The validate rows after it are the baseline, or a new baseline is recorded with its reason.

## Approval log

- 2026-11-18T13:46:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T14:05:02+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the three boxes are met: the PRRD exists with no rules and is tracked, the first mint after it prints no line with no project-id, and validate gives the baseline rows.

## Read before the init (2026-11-18)

TASK 1, READ: `~/.local/bin/trddgrep` (121 lines, read whole by the main session) is one launcher for `trddgrep`, `prrdgrep` and `specgrep`; it runs `scripts/<tool>.mjs` of the ai-maestro install recorded in `~/.local/share/aimaestro/install-root` (here `~/ai-maestro`) through tsx, with the caller's folder as the corpus. So every TRDD write of this session goes through the ai-maestro copy, not through `dist/` of this repository. TASK 2, READ in that copy (all 34 lines of `lib/trdd-*.ts` that name `project-id`, and the lines around three of them): (1) lint has no finding for a TRDD without `project-id:` (the comment of `lib/trdd-doctor.ts` 992 to 997 says the field is deliberately not checked), so the existing TRDDs are expected to stay as they are in validate; (2) with a project-id in the PRRD, `new` writes `scope: project` and `project-id: <id>` on a project TRDD (`lib/trdd-create.ts` 347, read as one line and not in its function); (3) with a project-id in the PRRD, an identity of the form `main-agent@X` is refused unless X is that id (`mainAgentProjectMismatch`, `lib/trdd-identity.ts` 74 to 78), so the id that init derives has to equal `3-pillars-tasks-management`, or the two scripts of the main session are refused from then on. THE ID INIT WOULD DERIVE, read in `src/lib/pillar/prrd-init.ts` 72 to 77 and 300 of this repository: the folder name of the main checkout, with every run of characters outside letters, digits, `.`, `_` and `-` made one `-`; `3-pillars-tasks-management` passes unchanged and is none of the forms YAML reads as a number or a date. `git check-ignore design/requirements/PRRD.md` exits 1 (not ignored; `design/.gitignore` holds one line, for the index files). Not run yet: the init itself. Whether the ai-maestro copy reads a PRRD written by this repository's build is recorded as untested on TRDD-H4MWHRP0.

## The init, run (2026-11-18)

RUN on 2026-11-18 at 13:57 by a worker with the one command `node dist/prrdgrep.mjs --design-dir <root>/design init --scope project` (exit 0). Its output, read whole by the main session: the folder `design/requirements` and the file `PRRD.md` created, the five other folders kept, `project-id 3-pillars-tasks-management`. The file (21 lines, read whole) holds the frontmatter with that id and the GOLDEN and SILVER headings, and no rule. DEVIATION from task 3: the init was not alone. The builder of the handoffs mod (files under `hooks/` only) and one probe session in a temporary folder were running; no writer of the TRDD corpus was. It was also run with `--design-dir`, which the task text does not show. CHECKS after it, by the main session: `git check-ignore` exits 1 for the file; `trddgrep validate` of the tool on PATH gives the 18 rows of the baseline (diff exit 0); `prrdgrep lint` exits 0 with the tool on PATH and with this repository's build (1 document, 0 records); the file is tracked since commit 8688479. THE FIRST MINT AFTER IT (batch `20261118ab`, TRDD-NYWPNV9P): exit 0, no line with `no project-id` in its log (count 0, against 1 to 3 per batch before), the author `main-agent@3-pillars-tasks-management` accepted, and the new TRDD carries `scope: project` and `project-id: 3-pillars-tasks-management`. So the copy of the tool on PATH reads a PRRD written by this repository's build, which TRDD-H4MWHRP0 records as untested. From now on new TRDDs carry the field and the older ones do not; validate has no finding for that.
