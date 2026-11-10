---
trdd-id: 6B56F0OZ
title: Clear the 27 baseline type errors
column: blocked
status: tasked
created: 2026-11-09T23:15:05+0100
updated: 2026-11-10T06:58:42+0100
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
blocked-by: ["decision:B8 (TRDD-XZ9YG6EU box 3) — keep or delete the vendored ai-maestro authority stack", 4RA6VW47]
pre-block-column: dev
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel); f=$(find "$root/design" -type f -name "*-XZ9YG6EU-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "B8 decided first for the vendored libraries" "$f"; fi'
blocker-holds-if: not-match:^- \[x\] B8 decided first for the vendored libraries
---

# Clear the 27 baseline type errors

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-10

NEXT ACTION: the OWNER answers B8 — keep the vendored ai-maestro authority stack for Step 8, or delete the 28-file dead set here (which would close most of TRDD-XZ9YG6EU). Everything else on this card is measured and ready to execute; see `## Blocker`.

WHY THAT IS NOT THIS SESSION'S DECISION, in one clause: plan §5.5 (design/specs/proposals/20261023-3-pillars-multiscope-workgroup-revision-plan.md:500) says Zesty Step 8 keeps ai-maestro's server copy of `lib/pillar` running until a separate card removes it, so whether these modules are dead at all depends on a bundle re-point that belongs to ai-maestro's scope, not to a type-check chore in this repository.

THE OLD EDGE WAS FALSE, and must not be re-added. Until 2026-11-10 this card carried `blocked-by: [XZ9YG6EU]`; completing that card would not decide B8, because its own Done-when asks for "B8 decided first" as a PRECONDITION, so the dependency ran backwards and the doctor would have released this card on a terminal column while B8 was still open (review fork, 2026-11-10). The blocked-by is now a `decision:` ref — the one blocker kind that never auto-clears (BLOCKER-DECISION-PENDING) — and `blocker-holds-if` reads XZ9YG6EU's "B8 decided" box, so the recipe's verdict and the real release condition are the same fact. A probe here is a PROXY, and it must be read as one: it reports whether XZ9YG6EU's box 3 is ticked, not whether B8 was decided, so a tick written without a decision, or a decision recorded anywhere else, and the recipe disagree; the `blocked-by:` decision ref is what actually holds the card, and the recipe only saves a reader the hunt.

MEASURED AGAIN 2026-11-10, by actual deletion in an isolated copy of the tree (`cp -R src /tmp/sim14`, delete the 14 erroring files, run the real `tsconfig.json` with an absolute `include` and `typeRoots`): 20 errors remain, all in the other 14 files. Deleting all 28 leaves 39 files and tsc exits 0. The earlier figure of 25 was a measurement artifact — a `files:` list that omitted the 14 roots still type-checked them through the survivors' imports, so their own 5 TS7006 were counted as if they had survived. The number on this card is 20, and it is the delete-then-run number.

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P09.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] `npm run typecheck` reports 0 baseline errors and tests/typecheck-baseline.txt is empty (CLAUDE.md: done means every type error fixed)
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

## Blocker

**Where the errors are.** All 27 baseline entries live in 14 of the 28 files: `agent-registry`, `aid-ledger-authority`, `amp-inbox-writer`, `authorization`, `governance-sync`, `governance`, `hosts-config`, `ledger-emit`, `signed-ledger`, `team-registry`, `trdd-verb-decision`, `user-registry`, `types/agent`, `types/governance`. Every one is a TS2307 against a sibling module this repository never carried (`../types/json-patch`, `../types/team`, `./agent-auth`, `./types/marketplace`, …) or a TS7006 in the same closure. The other 14 of the 28 are type-clean.

**The set is all-or-nothing, measured.** Deleting only the 14 erroring files leaves 20 errors, because the survivors import them — and every one of those 20 sits in one of the other 14 files (governance-peers, messageQueue, agent-workdir-policy, session-auth, security-config, agent-runtime), so the set closes only as a whole. Deleting all 28 is the only shape that reaches zero. The 28 are exactly the files no entry point reaches: an import-graph walk from the three CLI entries (static `from`, `import()` and `require()`) reaches 39 of the 67 files under `src/`, and `src/` contains no non-literal `require(` or `import(` at all, so the walk's blind spot is closed. All 28 are git-tracked and clean, so a deletion is restorable from HEAD.

**Reproducing the zero.** `tsc` must be pointed at a temporary config whose `include`, `exclude`, `paths` and `typeRoots` are all ABSOLUTE; a relative `exclude` list is resolved against the temp config's own directory, excludes nothing, and fails with TS18003. With the 28 absolute paths excluded, tsc prints zero errors.

**What stops it is a decision, not a measurement.** The plan (section 5.5, and Step 8) reserves whether this vendored authority stack stays in this repository at all, because Step 8 may re-point ai-maestro at the plugin bundle and make parts of it live again. TRDD-XZ9YG6EU is the card that records that reservation ("Dead in the bundle is not dead … decide after TRDD-TJ5EON8O and Step 8", with the box "B8 decided first for the vendored libraries" unchecked), but note what it actually asks: its subject is trimming dead EXPORTS inside the stack, and its own Done-when boxes order removals. Deleting the stack does not answer its question, it moots most of it: deleting the stack would satisfy the vendored-libraries half of its removals and answer its box 3, but its box 4 (json-io.ts saveJsonSafe and restoreRawSnapshot) is LIVE code reached from trdd-store.ts, so that box survives the deletion and stays open either way, and its pillar-core half (the dozen dead exports listed in its body) is untouched by it. So the choice between "keep the stack for Step 8" and "delete it and close XZ9YG6EU with it" belongs to whoever decides B8, and that is the USER: plan section 5.5 says Step 8 keeps ai-maestro's server copy of lib/pillar running until a separate card removes it, so the answer re-points ANOTHER project's bundle, and a session working in this repository has no standing to decide it. This card waits for that answer rather than making it.

**Cost of waiting, stated.** P09 sits on the plan's critical path: section 10 orders P01-P09 and holds the E17 Node-side cards until P09 lands, and section 11's end-to-end verification requires `npm run typecheck` to exit 0 with an empty baseline. Until B8 is answered, 27 baseline errors stay in the gate.

**Two cards share this ground.** TRDD-4RA6VW47 audits these same files and cannot audit what no longer exists, so it must land (or be closed) first — and it is still open (`live_auditing`, its own box 2 says it stays there until the audit finishes), five of its named subjects (authorization, agent-registry, team-registry, agent-runtime, messageQueue) being in the deletion set, so it is named in `blocked-by:` beside the decision. TRDD-AWA3FMWF owns the three devDependencies (`argon2`, `bcryptjs`, `fast-json-patch`) the deletion would leave unused: it INHERITS work from this card rather than gating it, and it can proceed in parallel, so it is a handoff and not a blocker.

**Two execution notes for whoever does it.** The baseline file must be emptied to ZERO BYTES, not given a comment line: `scripts/typecheck.mjs:31` splits on newlines and filters only blank lines, so a comment becomes a baseline entry that never matched an error and is reported `resolved (remove from baseline)` on every run. And emptying the file before deleting the set turns the gate red — "27 NEW error(s)", exit 1 — so both edits land in one commit.

**Shipped bundles are unaffected.** An esbuild probe over the real build options (the one `tests/bundle-no-aimaestro-stack.test.mjs` runs) lists none of the 28 in any of the three input graphs, so the deletion cannot change a bundle byte.
