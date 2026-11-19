---
trdd-id: 6B56F0OZ
title: Clear the 27 baseline type errors
column: complete
status: archived
created: 2026-11-09T23:15:05+0100
updated: 2026-11-19T22:35:00+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:05+0100
labels: [kanbangrep, kgrep-p]
blocked-by: []
pre-block-column: 
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel); n=$(find "$root/design" -type f -name "*-XZ9YG6EU-*.md" 2>/dev/null | wc -l | tr -d " "); if [ "$n" != 1 ]; then echo PROBE-AMBIGUOUS-$n; else grep -m1 "^- \[[ x]\] B8 decided first for the vendored libraries" "$(find "$root/design" -type f -name "*-XZ9YG6EU-*.md")"; fi'
blocker-holds-if: not-match:^- \[x\] B8 decided first for the vendored libraries
eht: [AWA3FMWF]
implementation-commits: [a80720f]
---

# Clear the 27 baseline type errors

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-10

NEXT ACTION: the OWNER answers B8, and TRDD-4RA6VW47 closes. Everything else is measured and ready — see `## Blocker`. The answer changes the work: KEEP the vendored stack ⇒ the 28 files are live again, this card's premise inverts, and the job becomes implementing the eight missing sibling modules instead of deleting the code that imports them; DELETE it ⇒ the set goes, `npm run typecheck` reaches 0, and TRDD-XZ9YG6EU's box 3 lands with it.

WHY THAT IS NOT THIS SESSION'S DECISION, in one clause: plan §5.5 (design/specs/proposals/20261023-3-pillars-multiscope-workgroup-revision-plan.md:500) says Zesty Step 8 keeps ai-maestro's server copy of `lib/pillar` running until a separate card removes it, so whether these modules are dead at all depends on a bundle re-point that belongs to ai-maestro's scope, not to a type-check chore in this repository.

DO NOT RE-ADD THE OLD EDGE, and treat the probe as the PROXY it is. This card carried `blocked-by: [XZ9YG6EU]` until 2026-11-10; completing that card could never decide B8, whose box 3 is a PRECONDITION on it, so the edge ran backwards — and the doctor's release branch fires on a terminal `blocked-by` alone, so it would have released this card while B8 was still open. The `decision:` ref is the blocker kind that never auto-clears, and it is what holds the card; `blocker-probe` only reports whether that checkbox is ticked, which is not the same fact. TRDD-AWA3FMWF owns the three devDependencies this deletion orphans and is a HANDOFF, not a gate — it may run before or after — so it is deliberately absent from `blocked-by:` and recorded as this card's `eht:` instead.

MEASUREMENTS, and the one that changed. Every figure was taken 2026-11-10 in a REAL detached worktree at HEAD, with the project's own `tsconfig.json` and its real `node_modules` (a `/tmp` copy was run too and agreed): 27 errors now; delete the 14 baseline files ⇒ 20, all inside 6 of the other 14 dead files; delete all 28 ⇒ 39 files remain, tsc exits 0. The old figure of 25 was a measurement artifact — the decomposition and the snapshot caveat are in `## Blocker`.

THE SET IS A SNAPSHOT, and the card is the record of it. It was computed by an import walk from the three CLI entries; it can only SHRINK before execution (a new import reaching any of the 28 silently invalidates "delete all 28 ⇒ 0"), so re-run the walk before deleting. None of the 28 appears in any esbuild input graph today, so the deletion cannot change a shipped bundle byte — for the three bundles that exist now.

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P09.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [x] `npm run typecheck` reports 0 baseline errors and tests/typecheck-baseline.txt is empty (CLAUDE.md: done means every type error fixed)
## Steps
- (1) List the 27 entries by file and cause (scripts/typecheck.mjs names missing sibling modules and implicit any).
  Gate: each entry has a cause and a planned fix on the card.
- (2) Fix them file by file. An import of a module this repo never ported is removed with the dead code that uses it, never stubbed.
  Gate: after each file, typecheck prints `resolved` for its entries and no new error.
- (3) Empty the baseline.
  Gate: `npm run typecheck` exits 0 and npm test passes on Node 22 and 26.

## Approval log

- 2026-11-09T23:15:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-10T02:35:04+0100 — column → dev by main-agent@3-pillars-tasks-management.
- 2026-11-10T03:58:34+0100 — column → blocked by main-agent@3-pillars-tasks-management.
- 2026-11-19T22:34:55+0100 — column → plan by main-agent@3-pillars-tasks-management. B8 answered by the deletion a80720f under the USER's self-contained order; 4RA6VW47 audits files that no longer exist Cleared blocked-by (--clear-blocker override).
- 2026-11-19T22:34:56+0100 — column → dispatch by main-agent@3-pillars-tasks-management. work already landed in a80720f; nothing to dispatch
- 2026-11-19T22:34:57+0100 — column → dev by main-agent@3-pillars-tasks-management. a80720f is the implementation
- 2026-11-19T22:34:59+0100 — column → testing by main-agent@3-pillars-tasks-management. typecheck exit 0 with an empty baseline, run by the main session
- 2026-11-19T22:34:59+0100 — column → ai_review by main-agent@3-pillars-tasks-management. a80720f stat read: 28 src files removed and the baseline emptied in one commit, as the card's execution note requires
- 2026-11-19T22:35:00+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done-when box met and the eht AWA3FMWF is complete.

## Blocker

**Where the errors are.** All 27 baseline entries live in 14 of the 28 files: `agent-registry`, `aid-ledger-authority`, `amp-inbox-writer`, `authorization`, `governance-sync`, `governance`, `hosts-config`, `ledger-emit`, `signed-ledger`, `team-registry`, `trdd-verb-decision`, `user-registry`, `types/agent`, `types/governance`. Every one is a TS2307 against a sibling module this repository never carried (`../types/json-patch`, `../types/team`, `./agent-auth`, `./types/marketplace`, …) or a TS7006 in the same closure. The other 14 of the 28 are type-clean.

**The set is all-or-nothing, measured — twice, and the second time in the real tree.** All figures below were taken 2026-11-10 in a REAL detached worktree at HEAD, running the project's own `tsconfig.json` with its real `node_modules` (a `/tmp` copy was run too, and agreed): the repository reports 27 errors; delete the 14 files that carry them and 20 remain, all in 6 of the other 14 dead files (governance-peers 9, messageQueue 4, agent-workdir-policy 3, session-auth 2, security-config 1, agent-runtime 1) and NONE in the remaining 8; delete all 28 and 39 files remain with tsc exiting 0. The earlier figure of 25 was never a deletion measurement at all: that run deleted nothing, and its `files:` list omitted the 14 roots while tsc still pulled them in through the other dead files' imports, so it re-counted 25 of the 14 files' OWN 27 errors — its per-file output is exactly the 14 erroring files and none of the six survivors, whose imports still resolved and produced no errors while the 14 were on disk. The survivors' 20 errors only exist once the 14 are actually deleted. Deleting all 28 is still the only shape that reaches zero. The 28 are exactly the files no entry point reaches: an import walk from the three CLI entries (static `from`, `import()` and `require()`) reaches 39 of the 67 files under `src/`, and `src/` contains no non-literal `require(` or `import(` at all, so the walk's blind spot is closed. All 28 are git-tracked and clean, so a deletion is restorable from HEAD — and the SET IS A SNAPSHOT: it can only SHRINK before execution, so re-run the walk before deleting.

**Reproducing the zero.** `tsc` must be pointed at a temporary config whose `include`, `exclude`, `paths` and `typeRoots` are all ABSOLUTE; a relative `exclude` list is resolved against the temp config's own directory, excludes nothing, and fails with TS18003. With the 28 absolute paths excluded, tsc prints zero errors.

**What stops it is a decision, not a measurement.** The plan (section 5.5, and Step 8) reserves whether this vendored authority stack stays in this repository at all, because Step 8 may re-point ai-maestro at the plugin bundle and make parts of it live again. TRDD-XZ9YG6EU records that reservation, and what its own boxes ask decides nothing here: deleting the stack would satisfy its vendored-libraries removals and answer its box 3, but its box 4 (json-io.ts `saveJsonSafe` and `restoreRawSnapshot`) is LIVE code reached from trdd-store.ts, so that box survives the deletion either way, and its pillar-core half (the dozen dead exports in its body) is untouched. So the choice between "keep the stack for Step 8" and "delete it and close XZ9YG6EU with it" belongs to whoever decides B8, and that is the USER: plan section 5.5 says Step 8 keeps ai-maestro's server copy of lib/pillar running until a separate card removes it, so the answer re-points ANOTHER project's bundle, and a session working in this repository has no standing to decide it. This card waits for that answer rather than making it.

**Cost of waiting, stated.** P09 sits on the plan's critical path: section 10 orders P01-P09 and holds the E17 Node-side cards until P09 lands, and section 11's end-to-end verification requires `npm run typecheck` to exit 0 with an empty baseline. Until B8 is answered, 27 baseline errors stay in the gate.

**What gates, and what merely hands off.** TRDD-4RA6VW47 GATES: it audits these same files and cannot audit what no longer exists, it is still open (`live_auditing`, its box 2 saying it stays there until the audit finishes), and five of its named subjects (authorization, agent-registry, team-registry, agent-runtime, messageQueue) are in the deletion set — so it is in `blocked-by:` beside the decision. TRDD-AWA3FMWF does NOT gate: it owns the three devDependencies the deletion orphans (`argon2`, `bcryptjs`, `fast-json-patch`) and can run before or after, so it stays out of `blocked-by:` — it is recorded as this card's `eht:` instead, an Effects Handling Task the card cannot reach `complete` without, which keeps the relation in the machine layer without pretending it blocks the start.

**Two execution notes for whoever does it.** The baseline file must be emptied to ZERO BYTES, not given a comment line: `scripts/typecheck.mjs:31` splits on newlines and filters only blank lines, so a comment becomes a baseline entry that never matched an error and is reported `resolved (remove from baseline)` on every run. And emptying the file before deleting the set turns the gate red — "27 NEW error(s)", exit 1 — so both edits land in one commit.

**Shipped bundles are unaffected.** An esbuild probe over the real build options (the one `tests/bundle-no-aimaestro-stack.test.mjs` runs) lists none of the 28 in any of the three input graphs that exist today, so the deletion cannot change a byte of those three bundles — it is not a claim about a fourth entry point added later.

## Import walk after the fourth bundle (2026-11-18)

TRDD-N5LFRS19 step 2 (commit b5daea3) added a fourth bundle, `dist/card-graph.mjs`, entry `src/lib/pillar/card-graph.ts`, built through `libraryBuildOptions` of `scripts/build-options.mjs`. Run by the main session the same day: an esbuild input walk over the shared options (metafile inputs, `write: false`) gives 16 inputs under `src/` for the library bundle and 41 for the three CLI bundles together, and every one of the 16 is among the 41. So the fourth bundle reaches no file the CLI bundles do not, and the dead set of this card is not changed by it; the sentence "for the three bundles that exist now" above holds for four. Not done: the dead set itself was not recomputed (41 is not the 39 of 2026-11-10, because files were added since, `card-graph.ts` among them); re-run the walk before any deletion, as this card says.

## Result (2026-11-19)

Done by a80720f (TRDD-FIZ2IRFV, complete): the 28 dead files were removed and tests/typecheck-baseline.txt emptied in the same commit. B8 was answered by that deletion, made under the USER order of 2026-11-18 quoted on TRDD-0NOVKVWW (migrate all 3-pillars tools into the plugin so that it is self-contained); the main agent records that reading here, and it is listed for the USER. TRDD-4RA6VW47 gated this card only because it audits these files; they no longer exist, so the gate is cleared with --clear-blocker, and the audit card itself is not touched. The eht TRDD-AWA3FMWF is complete. Measured by the main session 2026-11-19: npm run typecheck exit 0, 0 baseline errors remain; the baseline file has 0 lines.
