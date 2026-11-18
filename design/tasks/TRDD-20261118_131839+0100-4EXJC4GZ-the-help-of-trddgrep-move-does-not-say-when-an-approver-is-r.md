---
trdd-id: 4EXJC4GZ
title: The help of trddgrep move does not say when an approver is required
column: backburner
status: tasked
created: 2026-11-18T13:18:39+0100
updated: 2026-11-18T14:15:58+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:18:39+0100
implementation-commits: [f8f73ab]
---

# The help of trddgrep move does not say when an approver is required

## Issue

Read by the main session on 2026-11-18 while working TRDD-79G8IBJQ: the help of `trddgrep move` lists `--approver W` among its flags and says nothing about when it is needed. The rule is in the source only (`src/scripts/trddgrep.mjs` lines 2023 to 2040 and `resolveCliIdentity` of `src/lib/trdd-identity.ts`): a move that records an approver (into the archived zone, to `refused`, a proposal to `planned`) resolves an identity, and with neither the flag nor `AID_AUTH` on a machine whose agent registry has rows it is refused. A caller meets this as a move to `dev` that passes and a move to `complete` that is refused with the same command shape.

## Task

Add to the help of `move` one or two lines that say which moves need `--approver` and what a project's main session passes. Code of this repository: a worker writes it from a spec; no test is asked for a help line unless the repository already pins the help text in a test (look first).

## Acceptance

- [x] The help of `trddgrep move` states when `--approver` is required.

## Approval log

- 2026-11-18T13:18:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Follow-up for TRDD-79G8IBJQ (2026-11-18)

TRDD-79G8IBJQ is archived and takes no further line. Its last line concludes that the rule read in this repository's source is the rule of the tool on PATH, from 18 byte-identical lines and an identical `trdd-identity.ts`, while the two `trddgrep.mjs` files differ as wholes (2564 against 1901 lines). Compared afterwards by the main session, the helpers those 18 lines call: `lib/trdd-create.ts` (`readProjectId`) is byte-identical in both copies; `expectedZone` sits at line 374 of `trdd-vocabulary.ts` in both, and the diff of that file has hunks only from line 674 on (`splitFlowList` and `blockedWithoutBlockerViolation`), so that function and what it uses are identical. Not compared: the rest of the move code around those 18 lines (how the flags are parsed, what happens after the identity is resolved). FOR THE HELP LINE of this TRDD: the help text of `move` is at lines 2390 to 2400 of `src/scripts/trddgrep.mjs`, and no other file under `src/` or `tests/` holds its text (searched for two of its phrases), so no test pins it. The tool on PATH is the ai-maestro copy, so a help line added here shows only in this repository's build.

## Work done (2026-11-18)

DONE in commit f8f73ab. Six help lines under the flags line of `move` in `src/scripts/trddgrep.mjs` state the rule: a move that records an approver (into archived/, to `refused`, a proposal to `planned`) needs an identity; without the flag it takes the one of AID_AUTH, or `main-agent@<project-id>` on a machine with no agent registry; otherwise it is refused; a set AID_AUTH must agree with the flag, and one that does not resolve is refused (these last two lines were added after a review found the agreement rule missing). `dist/trddgrep.mjs` is rebuilt (`check:dist` says up to date) and committed with it. CORRECTION of the words "so no test pins it" above: they hold for the text of `move`, but the repository pins help sentences of other verbs in tests (`tests/set-title-rename.test.mjs`, `tests/positional-args.test.mjs`), so one test was added to `tests/move-gate.test.mjs`; that single file ran with 23 passed and 0 failed, and the bundle of the commit before holds the pinned phrase 0 times. LIMIT: the help shows in this repository's build only; the `trddgrep` on PATH is the ai-maestro copy. ALSO CHECKED for the follow-up above: the first branch of the launcher (`~/.local/scripts/trddgrep.mjs`) does not exist, so the launcher takes the install recorded in `install-root`; and `WORKING_COLUMNS`, which `expectedZone` uses, is defined at line 331 of `trdd-vocabulary.ts` in both copies, outside the hunks of their diff.
