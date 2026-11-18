---
trdd-id: N4G7N02D
title: A brief asked a mod test for real files in a temporary folder which the test kit refuses
column: backburner
status: tasked
created: 2026-11-18T13:01:32+0100
updated: 2026-11-18T13:34:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:01:32+0100
---

# A brief asked a mod test for real files in a temporary folder which the test kit refuses

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 11 and deviation 1), seen in its run 1: a test file of a mod cannot import `node:fs`; the kit refuses it with "a hooks module imports its own files by relative path and "claude-code", nothing else". The brief of increment 2, written by the main session, asked for tests on "real files in a temporary folder". The builder used an in-memory world instead and said so. The same wording would mislead the builder of a later increment.

## Task

Change the wording in the brief template and in the briefs still to be sent (converter increment 2, kanban mod) to "an in-memory world of the test kit", and say in them that a test file may import only its own files and `claude-code`.

## Acceptance

- [ ] The next brief for a mod test carries the corrected wording.

## Approval log

- 2026-11-18T13:01:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Progress (2026-11-18)

The corrected wording is written down for the next brief in `docs_dev/briefs/_mod-test-recipe.md` (an in-memory world of the test kit; a test file imports only its own files and `claude-code`). The box stays open until a brief that asks for mod tests is sent with it.

## Follow-up for TRDD-35NF7IIW (2026-11-18)

TRDD-35NF7IIW is archived and takes no further line (the tool refused an append to its Approval log), so the control a review asked for is recorded here, with the recipe both TRDDs share. The closing check (0 entries left in the temporary folder of a run) had no positive control. Now run by the main session: one test file with `TMPDIR` set to a folder that does not exist fails in 11 of its 21 tests with `ENOENT: no such file or directory, mkdtemp '<TMPDIR>/claude-plugin-test-XXXXXX'` (output `reports_dev/main-verify/tmpdir-control/run-missing-tmpdir.txt`, read whole). So the test runner honours `TMPDIR` and makes one folder of that name per test world there. With a real folder 0 entries were left after the run of one test file, for two different files (`debug-log.test.ts` and `handoffs.test.ts`). A search by that name finds 0 entries in `/private/tmp`, in the temporary folder of the user and under `tests_dev/`. Inferred and not seen: that with `TMPDIR` unset the runner makes those folders in one of the two default places, and that it removed them after the 16 earlier runs of the main session and the runs of the builder; the search was made after the fact.
