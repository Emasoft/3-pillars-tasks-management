---
trdd-id: 74CF317J
title: A refused automatic compaction shows the person nothing although the type declarations say one line says why
column: backburner
status: tasked
created: 2026-11-18T12:09:30+0100
updated: 2026-11-18T12:13:51+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:09:30+0100
---

# A refused automatic compaction shows the person nothing although the type declarations say one line says why

## Issue

Seen on 2026-11-18 in run B of the automatic probes of TRDD-XHHL29MP (Claude Code 2.1.327, window set with `--autocompact 100000`): a mod answered `{ skip: <reason> }` to four automatic compactions. The main session read the pane region of that run itself (`reports_dev/sonnet-worker/XHHL29MP-auto/runB-out.md`, lines 82 to 113): between the prompts there are only the lines the probe plugin wrote itself and the model's replies; the reason string occurs 0 times in the whole output and in the raw transcript, and "Not compacted" occurs 0 times. A manual `/compact` that is refused shows "Not compacted" and the reason (probe runs 1 and 2). The only trace for the person was a later `/context` line: "Context is 5.8k tokens past the 100k-token compaction window — run /compact to reduce usage."

The generated type declarations of the same build say of a skipped compaction: "on `precompute` nothing is computed or kept; on any other trigger the conversation stays as it is and one line says why" (`claude-code/index.d.ts`, the comment above `SessionCompactSkipped`, read by the main session). For the trigger `auto` the run shows no such line. Not tried: the trigger `plugin`; a refusal by a classic PreCompact hook; whether the line goes somewhere the pane capture misses.

What follows for this plugin: a mod of this plugin that ever refuses a compaction which is not manual must tell the person itself why. The handoffs mod (TRDD-0AL0B4Z0) never refuses one by its design, so nothing changes there now.
TWO LIMITS of what was seen, to be kept wherever this is quoted: the refusal was seen only with a window of 100000 set by the launch flag, never at the model's real limit; and "shows nothing" means nothing in a capture of the tmux pane and nothing in the transcript, so a line shown somewhere the capture misses is not ruled out.

## Task

1. Keep the rule above where the mods of this plugin take their rules from.
2. Whether to report the difference between the declarations and the run to the maker of Claude Code is the USER's decision (it is outward-facing).

## Acceptance

- [ ] The rule is written in the mods rules of this plugin, or on the TRDD of every mod that can refuse a compaction.
- [ ] The USER has said whether the difference is reported.

## Approval log

- 2026-11-18T12:09:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
