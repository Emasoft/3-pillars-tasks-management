---
trdd-id: 16CBMUZU
title: atomicWrite reads a directory's mode before rename fails EISDIR
column: complete
status: archived
created: 2026-12-04T21:19:19+0100
updated: 2026-12-04T21:26:04+0100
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
approval-datetime: 2026-12-04T21:19:19+0100
implementation-commits: [a613031]
---

# atomicWrite reads a directory's mode before rename fails EISDIR

## Problem

`atomicWrite` and `atomicWriteSync` in `src/lib/pillar/edit.ts` resolve the target mode with a stat. `stat()` succeeds on a DIRECTORY, so a directory-shaped target copies that directory's mode onto the temp file before `rename` fails with `EISDIR`.

## Why it matters

The catch path unlinks correctly, so no residue is left and the async suite's "fails on a directory-shaped target without residue" covers the outcome. What it does not cover is the mode read itself: the value is meaningless, and the code has no guard that would stop it mattering if the rename were ever reordered, retried, or run on a platform where it succeeds.

## Done when

- [x] Decide one of the two outcomes and say why in the code: guard the stat with an `isFile()` check, or record that the current order makes the read harmless by construction
- [x] If guarded, both writers carry the same guard and a test pins a directory-shaped target
- [x] The async and sync contract suites still pass

## Origin

Found 2026-12-04 while reading the async `atomicWrite` for TRDD-UJHD36GF's standing disclosure. Recorded there as an out-of-scope note; it could not stay on that card (archived) and it is the only actionable item among the records stranded by that close.

## Approval log

- 2026-12-04T21:19:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-04T21:26:04+0100 — COMPLETE by main-agent@3-pillars-tasks-management. guarded with isFile() through the extracted resolveExistingMode; red-first measured (10 pass / 1 fail with the rule reverted); async 11/11, sync 7/7, build and check:bundles clean, typecheck 0 baseline, eslint clean.
