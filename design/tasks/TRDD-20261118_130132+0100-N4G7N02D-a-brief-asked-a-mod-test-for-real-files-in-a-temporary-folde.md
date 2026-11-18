---
trdd-id: N4G7N02D
title: A brief asked a mod test for real files in a temporary folder which the test kit refuses
column: backburner
status: tasked
created: 2026-11-18T13:01:32+0100
updated: 2026-11-18T13:10:54+0100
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
