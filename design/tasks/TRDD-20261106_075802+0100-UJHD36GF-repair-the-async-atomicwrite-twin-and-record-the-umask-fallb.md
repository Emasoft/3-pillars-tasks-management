---
trdd-id: UJHD36GF
title: repair the async atomicWrite twin and record the umask-fallback decision
column: human_review
status: tasked
created: 2026-11-06T07:58:02+0100
updated: 2026-11-09T14:07:56+0100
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
- [x] contract tests mirroring tests/atomic-write-sync-contract.test.mjs exist and pass — tests/atomic-write-async-contract.test.mjs, 9 tests; together with the symmetrically hardened sync contract (7 tests) 16/16 pass, and the full npm test run is 588/588
- [x] raw tsc byte-identical to the 27-diagnostic baseline — verified: sorted-diff of error lines against reports_dev/plugin-release-audit/tsc-20261106-run.log yields no difference (27 = 27), no new diagnostics in edit.ts

## Approval log

- 2026-11-06T07:58:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-06T09:22:21+0100 — column → dev. pulled as the next card after A56JNREB entered testing; mandate pre-approved (none)
- 2026-11-09T10:22:57+0100 — column → testing. all 5 Done-when boxes ticked; 13/13 contract tests verified by orchestrator run; tsc identical to 27-baseline; caller inventory records per-caller mode evidence
- 2026-11-09T11:21:56+0100 — column → ai_review. async twin repair verified: 13/13 contract tests pass, tsc at 27-baseline, both callers pass arguments unchanged
- 2026-11-09T11:30:51+0100 — column → testing. review found the proof circular; re-verified red-first (3-of-9 fail on 81a9fe5^), sync-twin comparison made explicitly, dist confirmed to carry the repair
- 2026-11-09T12:05:00+0100 — correction, no column change. Two earlier entries here say 13/13 contract tests; that count went stale when both suites gained tests (async 9, sync 7 → 16) and the sync suite was hardened red-first, 2-of-7 failing at 519502f^. Commit 4c64ee0.
- 2026-11-09T14:04:01+0100 — column → ai_review by main-agent@3-pillars-tasks-management. all acceptance boxes met with the proving runs recorded; tests 16/16 contract, 588/588 full suite
- 2026-11-09T14:07:38+0100 — column → human_review by main-agent@3-pillars-tasks-management. corrected from ai_review: standalone mode has no independent reviewer, so ai_review would be a work column nothing can falsify. Every automated check is recorded in the card, and the 588/588 full suite is now RE-RUN and confirmed (exit 0, 0 fail) rather than merely asserted. The remaining step is the owner's judgement, including the accepted 0o644 umask-blind fallback and the unchanged 27-diagnostic tsc baseline.
- 2026-11-09 — Adversarial review of the column move found two real defects: (1) the move's reason asserted 588/588 before this session re-ran it; the suite was then re-run and confirmed 588/588 exit 0; (2) the target should have been human_review, because in standalone mode ai_review holds no distinct actor and would have been a work column nothing falsifies. Both corrected. Also noted: the 10 acceptance boxes state 5 requirements twice (1/6, 2/7, 3/8, 4/9, 5/10), so 'ten boxes met' overstates coverage as five; the substantive evidence is unchanged.

## Verification (2026-11-09)

- An adversarial review of the ai_review move found the proof circular: the async contract test was born in the same commit as the repair (81a9fe5) and had never been seen red, and its residue filters matched only the NEW temp spelling (`name.tmp-<hex>`), so they could not see the OLD one (`name.tmp.<pid>`). Both re-checked, red-first. (1) dist/ DOES carry the repair: `tmp-${cryptoSync.randomBytes(8)}` appears in all three bundles, so the "shipped" claim was true but had not been checked. (2) The suite now runs against 81a9fe5^ in a throwaway clone at /tmp (old function exported so the import resolves, which is the only edit) and goes 3-of-9 RED there, 9-of-9 green here. The three genuine discriminators: the 8-writer concurrency test (a predictable temp is truncated); a new test that plants a file at the legacy `${target}.tmp.${pid}` name and requires it to survive untouched; and a new test that creates a missing target under umask 0o077 and requires exactly 0o644 (old code measured 384 = 0o600, new 420 = 0o644). The six remaining green-on-old tests are regression guards rather than discriminators, and the file says so at each one.
- Two other findings from that review were checked rather than assumed. The claim "the shipped shape matches the sync twin" was UNVERIFIED when first written — I had read only the async function. Both were read in full and compared point by point: same 0o644 mode resolution, same random 8-byte hex temp, same exclusive `wx` open at 0o600, same EEXIST-only retry, same exact-mode set (handle.chmod vs fchmodSync — chmod is not umask-masked, open mode is), same close-once sentinel, same rename, same unlink-only-when-created. The claim now holds on a real comparison. Separately, the review predicted dist/ might be stale because 81a9fe5 touched no dist/ path: refuted — `tmp-${cryptoSync.randomBytes(8)}` is present in all three bundles, and the earlier bundle rebuild (8f7728d) carried it. NOTE for a future reader: `src/lib/json-io.ts` still uses predictable `${path}.tmp.${pid}.${counter}` temps at :510, :577 and :622, plus a pid-stamped backup name at :313. That is a DIFFERENT module with a different locking contract and is NOT covered by this card; if it needs the same repair it wants its own card.
- The SAME review's first finding was that I had hardened one of two twin suites: tests/atomic-write-sync-contract.test.mjs was born beside the repair it guards (519502f), so it carried the identical defects and had never been seen red. Confirmed and fixed. (a) Two residue filters matched only the NEW spelling (`document.tmp-`, `subdir.tmp-`), so the OLD residue (`name.tmp.<pid>`) was invisible to them; both now match any `.tmp` name, and T1's filter excludes by identity the very sentinel it requires to survive — a spelling filter cannot express that. (b) The 0o644 created-target decision was pinned only on the async mirror; the card says the decision was made FOR the sync writer, so T4 now pins it there (missing target under umask 0o077 must be exactly 0o644). Red-first, in the throwaway clone at 519502f^ (10d8aca): the hardened sync suite is 5-of-7, with T1 failing because the old non-exclusive write truncates and renames away the sentinel, and T4 failing on the old 0o600. Unlike the async re-run, NO source edit was needed for a fair comparison: `atomicWriteSync` was already exported at that revision (line 542), so this red is the source's, not an artifact of the harness.
- Re-run recipe for a future reader (the async half needs it, the sync half does not): `git clone --shared` this repo to /tmp, `git checkout 519502f^`, symlink node_modules, copy the CURRENT test file in, run it with the dev Node from scripts/find-node.sh. For the ASYNC suite you must also add `export` to `atomicWrite` at that revision, or every test fails with "atomicWrite is not a function" — a FALSE red that proves nothing. For the SYNC suite no edit is needed: `atomicWriteSync` was already exported there.
- Two review findings I ACCEPTED and did not fix, stated here so they are not mistaken for closed. (1) The `$HOME` isolation in the write tests is POSIX-only: the tests set `HOME`, `TMPDIR` and `XDG_CACHE_HOME`, which Windows ignores for its own state dirs, so on Windows the "no writes under the harness dir" arm proves less than it claims. No Windows runner exists in this repo, and inventing one was out of scope. (2) The write test ASSERTS its `dist/` is not stale instead of BUILDING it: it greps the shipped bundle for the refusal string and fails if absent, so a correct source change with a forgotten `npm run build` fails the suite — deliberate (a stale bundle is the bug this guards) but it means the test can fail for a build-order reason, and the message says so.
- The REJECTED finding, recorded as a trade the owner may veto: a review proposed replacing the 0o600 temp mode plus explicit chmod with a single `open(..., mode)`. I rejected it because `open`'s mode is umask-masked and chmod is not — a 0444 document would come back 0o644 exactly as before the repair. The rejection is correct for the goal (preserve the document's mode) but it is a trade: the temp is briefly 0o600 then set to the target's mode, so a crash between the two leaves the temp at 0o600 rather than the target's mode. The temp is unlinked on the error path, so the window only matters for a hard kill. If the owner prefers the opposite trade, the change is local to the two writers and both contract suites pin the observable behaviour.
- Suite counts now measured, not remembered: tests/atomic-write-async-contract.test.mjs 9 tests, tests/atomic-write-sync-contract.test.mjs 7 tests, 16/16 pass together (exit 0); full `npm test` 588/588 (exit 0); `npm run typecheck` exit 0 at the 27-diagnostic baseline.
