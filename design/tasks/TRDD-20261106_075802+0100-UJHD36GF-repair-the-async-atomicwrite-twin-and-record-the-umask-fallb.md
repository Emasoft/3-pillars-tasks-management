---
trdd-id: UJHD36GF
title: repair the async atomicWrite twin and record the umask-fallback decision
column: todo
status: tasked
created: 2026-11-06T07:58:02+0100
updated: 2026-11-06T08:02:36+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-06T07:58:02+0100
---

# repair the async atomicWrite twin and record the umask-fallback decision

## Problem

The async twin `atomicWrite` in src/lib/pillar/edit.ts (~line 455) carries the identical defect class the sync `atomicWriteSync` had before commit 519502f: a predictable `.tmp.<pid>` temp name, a non-exclusive write that silently truncates a colliding temp, and a catch-path unlinkSync that can delete a temp this call never created.

## Commit-review dispositions carried from 519502f (review round 2, 2026-11-06)

- The 0o644 created-target fallback is umask-blind: the old code created a missing target at 0o666 & ~umask (0o600 under umask 0o077); the new one is exactly 0o644. Decision: this is ACCEPTED as the deliberate created-target mode for the sync writer, but the code comment "the old code also created the target in that case — keep that semantics" is affirmatively inaccurate about MODE — correct it (existence semantics kept, mode semantics changed) and record the decision here when the twin repair touches this function.
- The commit message word "crash-safe" overclaims: the change is process-crash-safe (no truncated/half-written target), not power-loss-safe (no fsync before close, no directory fsync after rename). No regression — same gap as the old code.
- Second most-likely-wrong (advisory): the stale-mode window — statSync reads the mode before the rename; a concurrent chmod between the two is silently overwritten. Narrow; documented, not actionable now.

## Done when

- [ ] async atomicWrite uses the same shape as the repaired atomicWriteSync (random temp, wx, EEXIST-only retry, 0o600 open + fchmod, close-once, rename, unlink-only-when-created); the 0o644-exact umask-blind created-target fallback recorded above for the sync writer is accepted FOR THE TWIN TOO — do not invent a different fallback (e.g. 0o666 & ~umask)
- [ ] its callers are inventoried; every caller still passes its arguments unchanged
- [ ] the edit.ts comment "keep that semantics" is corrected to say existence semantics kept, mode semantics changed (0o644 exact, umask-blind, accepted)
- [ ] contract tests mirroring tests/atomic-write-sync-contract.test.mjs exist for the async twin and pass
- [ ] raw tsc is byte-identical to the 27-diagnostic baseline (sorted-diff of error lines against reports_dev/plugin-release-audit/tsc-20261106-run.log), no new diagnostics in edit.ts

## Approval log

- 2026-11-06T07:58:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
