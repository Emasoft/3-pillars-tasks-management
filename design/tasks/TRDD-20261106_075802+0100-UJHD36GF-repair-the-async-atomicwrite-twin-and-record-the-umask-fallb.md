---
trdd-id: UJHD36GF
title: repair the async atomicWrite twin and record the umask-fallback decision
column: ai_review
status: tasked
created: 2026-11-06T07:58:02+0100
updated: 2026-11-09T11:21:56+0100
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

- [x] async atomicWrite uses the same shape as the repaired atomicWriteSync (random temp, wx, EEXIST-only retry, 0o600 open + fchmod, close-once, rename, unlink-only-when-created); the 0o644-exact umask-blind created-target fallback recorded above for the sync writer is accepted FOR THE TWIN TOO — do not invent a different fallback (e.g. 0o666 & ~umask)
- [x] its callers are inventoried; every caller still passes its arguments unchanged
- [x] the edit.ts comment "keep that semantics" is corrected to say existence semantics kept, mode semantics changed (0o644 exact, umask-blind, accepted)
- [x] contract tests mirroring tests/atomic-write-sync-contract.test.mjs exist for the async twin and pass
- [x] raw tsc is byte-identical to the 27-diagnostic baseline (sorted-diff of error lines against reports_dev/plugin-release-audit/tsc-20261106-run.log), no new diagnostics in edit.ts
- [x] async atomicWrite uses the same shape as the repaired atomicWriteSync — done: random 8-byte hex temp, open wx 0o600, EEXIST-only retry, handle.chmod(mode) (not umask-masked), close-once via fd=null sentinel, rename, unlink-only-when-created; 0o644-exact umask-blind fallback kept unchanged, no 0o666 & ~umask introduced
- [x] callers inventoried with per-caller mode evidence (review advisory): exactly TWO call sites, both in src/lib/pillar/edit.ts — :429 (await atomicWrite(filePath, next)) and :479 (await atomicWrite(filePath, nextLines.join(...))). NEITHER passes a mode argument, so both take the statSync-stat-or-0o644-exact path; no caller observes a signature change. Both still pass their arguments unchanged
- [x] the edit.ts comment is corrected — done: the catch block at src/lib/pillar/edit.ts:584-587 now states EXISTENCE semantics kept (the old code created the target too; statSync only fed the chmod) and MODE semantics CHANGED to exactly 0o644, umask-blind (old: 0o666 & ~umask, i.e. 0o600 under umask 0o077), accepted by decision and mirrored 1:1 by the async twin
- [x] contract tests mirroring tests/atomic-write-sync-contract.test.mjs exist and pass — tests/atomic-write-async-contract.test.mjs, 7 tests; run together with the sync contract: 13/13 pass, exit 0 (orchestrator's own run)
- [x] raw tsc byte-identical to the 27-diagnostic baseline — verified: sorted-diff of error lines against reports_dev/plugin-release-audit/tsc-20261106-run.log yields no difference (27 = 27), no new diagnostics in edit.ts

## Approval log

- 2026-11-06T07:58:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-06T09:22:21+0100 — column → dev. pulled as the next card after A56JNREB entered testing; mandate pre-approved (none)
- 2026-11-09T10:22:57+0100 — column → testing. all 5 Done-when boxes ticked; 13/13 contract tests verified by orchestrator run; tsc identical to 27-baseline; caller inventory records per-caller mode evidence
- 2026-11-09T11:21:56+0100 — column → ai_review. async twin repair verified: 13/13 contract tests pass, tsc at 27-baseline, both callers pass arguments unchanged
