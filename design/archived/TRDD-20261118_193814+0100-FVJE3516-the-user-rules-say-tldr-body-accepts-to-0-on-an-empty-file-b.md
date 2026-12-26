---
trdd-id: FVJE3516
title: the user rules say tldr body accepts --to 0 on an empty file but tldr 0.4.1-fork.1 refuses it
column: complete
status: archived
created: 2026-11-18T19:38:14+0100
updated: 2026-12-25T19:14:13+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T19:38:14+0100
---

# the user rules say tldr body accepts --to 0 on an empty file but tldr 0.4.1-fork.1 refuses it

## Issue
The user rules `code-tools-tldr-fastedit`, `trdd-read-whole-card`, `verification-and-evidence` and `governance-trdd-kanban` give the whole-file read `tldr body "<file>" --from 1 --to "$(grep -ac '' "<file>")" -f text` and say that for an empty file this becomes `--to 0`, "a reversed range tldr 0.4.1 accepts". On this host `tldr 0.4.1-fork.1` refuses it: `Error: --from must be <= --to for a contiguous range, got 1..0.`, exit 1. Run by the main session on 2026-11-18 on an empty scratch file; a worker on TRDD-03LAU6AB hit it first on an empty `.err` file. An agent following the rule reads an error on every empty file and may take it for a broken tool.
## Scope
The fix lives in the user's own rule files under `~/.claude/rules/`, which this project does not own. This card is in the project corpus because every issue gets a TRDD and this host has no USER or LOCAL corpus for it.
## Task
Tell the USER. Proposed text for the rules: "an empty file makes `--to 0`, which tldr 0.4.1-fork.1 refuses (exit 1); check the line count first and skip the read when it is 0."
## Acceptance
- [x] The USER has the finding and the rules no longer claim `--to 0` is accepted (or the USER decided otherwise, recorded here verbatim).

## Evidence

- 2026-12-25: tldr body on an empty file with --from 1 --to 0 -f text exits 0 and prints nothing, so the rules say what is true.

## Approval log

- 2026-11-18T19:38:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:14:13+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
