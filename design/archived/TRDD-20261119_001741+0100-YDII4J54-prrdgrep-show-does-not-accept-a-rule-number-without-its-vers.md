---
trdd-id: YDII4J54
title: prrdgrep show does not accept a rule number without its version as the PRRD rule requires
column: complete
status: archived
created: 2026-11-19T00:17:41+0100
updated: 2026-11-19T19:48:37+0100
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
approval-datetime: 2026-11-19T00:17:41+0100
implementation-commits: [877c028]
---

# prrdgrep show does not accept a rule number without its version as the PRRD rule requires

## Issue
Measured on a scratch corpus made by `prrdgrep init` in the session scratchpad, 2026-11-19, main session: `show 1` exits 1 (no PRRD record "1"); `show S1.1` works. `rules/prrd-design-rules.md` line 68 and `rules/references/prrd-design-rules-full.md` near line 129 say tools MUST accept the number alone (`70`), ignoring the letter.
## Task
Resolve a bare number to the rule with that number (any version), or change the rule with the USER word; pin with a test.
## Acceptance
- [x] `show <number>` finds the rule, or the rule no longer requires it.
- [x] show G58, show 58 and show S58 print the current version of rule 58 (carried from TRDD-9T9I8K65).
- [x] A number with no version that names no rule still exits 1 with the not-found message.
- [x] Every other prrdgrep verb that takes a rule id (edit, set, show --json) accepts the same form, or this card lists the verbs that do not and why.
- [x] One test per case; each behaviour test fails on the code before the fix, while the three not-found controls (show 99, set 99, show 058) pass before and after by design (main-agent ruling 2026-11-19; box text widened from "each failing on the code before the fix").

## Approval log

- 2026-11-19T00:17:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:12:23+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high
- 2026-11-19T19:48:36+0100 — column → testing by main-agent@3-pillars-tasks-management. 5 boxes met; dist verified
- 2026-11-19T19:48:36+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main read the src diff whole and the dist-verify report
- 2026-11-19T19:48:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. 877c028; 5 of 5 boxes.

## Design (2026-11-19)

Main-agent ruling (revised 2026-11-19): fix the tool, keep the rule text (rules/prrd-design-rules.md requires lookups to accept the bare number, and a citation with no version means the rule as it reads now). show and show --json resolve a bare number (or G58/S58) to the one rule with that number at its current version. edit accepts the bare form too, because its --expect guards the content. set does NOT: a full id pins the version, and that pin is the only staleness guard set has (it has no --expect), so set given a bare number refuses with exit 2 and names the full-id form. Duplicate card TRDD-9T9I8K65 is superseded by this one.

## Results (2026-11-19)

Changed: src/lib/pillar/kinds.ts (PillarKind.numberOf hook; PRRD_KIND.numberOf with a WHY comment), src/lib/pillar/store.ts findRecord (bare-number branch; a number that two declarations share throws), src/lib/pillar/cli.ts (set: the lookup runs first, then a bare number is refused with exit 2 naming the rule's real current id, so set G58 names S58.2 and set 99 exits 1 not-found; show help line names a bare rule number for PRRD). New file tests/prrd-bare-number.test.mjs with 14 tests. R/dist not written.
Fail before (old R/dist/prrdgrep.mjs, reports_dev/fast-worker/ydii/v6-bare-number-olddist.txt): 11 fail, 3 pass. Pass after (scratch build reports_dev/fast-worker/ydii-build, reports_dev/fast-worker/ydii/v6-bare-number-scratch.txt): 14 pass, 0 fail. Box 5 ruling (main agent, relayed to the worker in this session, not on this card before): the not-found control test is exempt from fails before the fix. 11 of 13 original tests fail before the fix; the 2 passes are not-found controls by design (show 99, set 99). show 058 was added later as a third control, and box 5 stays unticked until the main agent confirms it is covered by the exemption; all 11 other new tests fail on the old build.
Regression on the scratch build (reports_dev/fast-worker/ydii/v4-*.txt): prrd-add-edit 45/45, prrd-init 46/46, prrd-meta-block 131/131, prrdgrep-golden-guard 8/8, all pass. positional-args.test.mjs 30/30 pass (reports_dev/fast-worker/ydii/v4-positional-args.txt), but it runs dist/ with no override, so that run tested the OLD dist, not this change. npm --prefix R run typecheck: exit 0, 0 baseline errors remain (reports_dev/fast-worker/ydii/typecheck-v5.txt, run after the last source edit). Verb list: show, show --json and edit accept a bare number; set refuses it with exit 2 (names the rule's real current id) and writes nothing; search (prrdgrep 58 as a pattern) is unchanged.
Not verified: R/dist was not rebuilt (the main agent builds it), so every result here comes from a scratch build, and check-dist was not run (dist is stale). Contract tests ran against a scratch root (reports_dev/fast-worker/ydii/contract-root) holding a copy of the scratch bundle: frontmatter-no-exec 13/13 pass (reports_dev/fast-worker/ydii/v6-frontmatter-no-exec.txt); janitor-contracts 8/9 in the scratch root (reports_dev/fast-worker/ydii/v7-janitor-contracts.txt; its one failure is ERR_MODULE_NOT_FOUND for src/lib/gray-matter-nocache.ts, which the scratch root lacks) and 9/9 in the real repo (reports_dev/fast-worker/ydii/real-janitor-contracts.txt). The real-repo CLI tests in that file ran against the OLD dist, so they say nothing about this change. The main agent must run both contract tests and tests/prrd-bare-number.test.mjs in the real repo after rebuilding dist. Leading-zero form show 058 is pinned as not found (exit 1). The bare form 58. is untested. The full suite and eslint were not run.
Main agent 2026-11-19 ~19:50: code read in full (cli.ts set refusal, kinds.ts numberOf, store.ts bare branch); a shared number throws in findRecord and the outer catch of runPillarCli exits 2 ('could not run'). Rulings: set refuses a bare number (card Design, confirmed); show 058 is a not-found control, so box 5 was widened to exempt the three controls, and it is ticked once the rebuilt-dist run confirms 11 behaviour tests fail before and all pass after.
Main agent ~19:55: box 5 ticked under the widened text. Fail before: old dist, reports_dev/fast-worker/ydii/v6-bare-number-olddist.txt, 11 behaviour tests fail and the 3 not-found controls pass. Pass after: rebuilt dist (byte-identical to the scratch bundle by cmp), 6 single files 157 pass 0 fail (reports_dev/fast-worker/20261119_194602+0100-YDII4J54-dist-verify.md); check:dist 0; typecheck 0 with tsconfig at HEAD (the uncommitted checkJs flip of CZHZH4S4 was stashed, which is what made it exit 1).
