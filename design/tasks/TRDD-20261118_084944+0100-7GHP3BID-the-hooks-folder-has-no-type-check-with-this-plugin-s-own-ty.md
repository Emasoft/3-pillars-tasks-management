---
trdd-id: 7GHP3BID
title: The hooks folder has no type-check with this plugin's own types and no lint
column: backburner
status: tasked
created: 2026-11-18T08:49:44+0100
updated: 2026-11-18T11:32:27+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:44+0100
---

# The hooks folder has no type-check with this plugin's own types and no lint

## Issue

`npm run typecheck` covers `src/` and reports "27 baseline errors remain" (TRDD-6B56F0OZ). The mods under `hooks/` are TypeScript that only the engine compiles: their type-check needs the types the engine generates on a live load of this plugin. For the commits 0d8bcc0, 6b65940 and 7e14520 the only type-check of `hooks/` was a proxy run with the generated types of another plugin. No lint is configured for `hooks/` (see also TRDD-CCBU7HOP and TRDD-CZHZH4S4, which name `src/` and the CLI scripts).
Further case, 2026-11-18 (commit 54244b8, TRDD-4CMN5E0B): 232 lines were removed from two hooks modules and one test file, and no compiler saw the result, because the types of the mod API are not generated in this repository; "no unused import, no dangling reference" rests on a grep by whole word and on the test runner, which does not check types.
Met again on 2026-11-18, by the report of the builder of TRDD-WYTB5TM5 increment 1, not run by the main session: `tsc` with `--noPropertyAccessFromIndexSignature` reports TS4111 at `hooks/switches/logic.ts` (280,20) and (281,20) for the properties `switch` and `on`; whether the tsconfig generated for mods sets that flag is unknown. The evidence file is named in `reports_dev/mods-expert-developer-agent/20261118_105616+0100-converter-logic-increment-1.md` (section Issues met).
Read by the main session on 2026-11-18: the folder `.claude-plugin/` of this repository holds only plugin.json, and line 2 of `hooks/tsconfig.json` extends `../.claude-plugin/types/tsconfig.json`, which does not exist; so no type-check of hooks/ can run in the repository as it stands. By the report of the builder of TRDD-0AL0B4Z0 its own type-check used the types of 2.1.317 copied into a staged copy.
A LEAD, not a route yet (2026-11-18). Read by the main session: the throwaway plugin of TRDD-XHHL29MP has a folder `.claude-plugin/types/` with declarations whose first line is "Written by Claude Code 2.1.327", a tsconfig.json and a `.gitignore` that ignores the whole folder; what generated it was not established. TRIED by the main session at c056133: on a staged copy of this plugin with a wired hooks.json, under a throwaway home, `claude plugin validate` passed (exit 0) and generated NO types folder; `tsc` 7.0.2 over hooks/ then failed with TS5083 (the extended tsconfig cannot be read) and 213 output lines that follow from the missing declarations. A staged copy made for `claude plugin test` had no types folder either (one copy looked at). NEXT: find which command writes the folder (the agent ran its commands under the real home, the trial under a throwaway one).

## Task

Make a type-check of `hooks/` that runs in this repository without a live session (a committed or generated copy of the types, with a check that it is current), and say what lints it.

## Acceptance

- [ ] One command type-checks `hooks/` with this plugin's own types, and its result is recorded for the current tree.

## Approval log

- 2026-11-18T08:49:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:35+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
