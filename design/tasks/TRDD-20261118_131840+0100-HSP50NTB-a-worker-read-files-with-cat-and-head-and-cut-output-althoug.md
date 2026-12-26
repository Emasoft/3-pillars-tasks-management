---
trdd-id: HSP50NTB
title: A worker read files with cat and head and cut output although the common rules for workers forbid it
column: backburner
status: tasked
created: 2026-11-18T13:18:40+0100
updated: 2026-12-26T05:51:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:18:40+0100
---

# A worker read files with cat and head and cut output although the common rules for workers forbid it

## Issue

From the harness review of the sonnet worker that built the tracked type-check command (TRDD-7GHP3BID, 2026-11-18), confirmed by the worker's own report (`reports_dev/sonnet-worker/20261118_131449+0100-7GHP3BID-typecheck-hooks-command.md`, section "Process deviations"): the worker used `cat`, `head`, `sed -n` and `| head -N` on several commands, against rules 4 and 6 of `docs_dev/worker-common-rules.md`, and after the review named it, it ended two more calls in `| head -1`. By its report no judgement rested on a cut output; the main session did not check that against the worker's transcript. The rules were read by the worker at the start (its first command), so the cause is not that it never saw them.

## Task

1. Find out why the rule did not hold: look at how many earlier workers of this session did the same (their reviews are in the session), and whether the wording of rules 4 and 6 leaves room (for example for "orientation" reads).
2. Change what the finding points to: the wording of the rules, their place in the prompt, or a check the main session runs on a worker's commands before it accepts a handback.

## Acceptance

- [ ] The cause is stated from more than this one worker.
- [ ] The change is made and the next worker handback is checked against it.

## Approval log

- 2026-11-18T13:18:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## The main session did the same (2026-11-18)

Found by the harness review of 2026-11-18, in the very stretch in which the main session minted this TRDD: its own commands cut output with `cut -c1-260`, `cut -c1-200`, `cut -c1-220`, `cut -c1-170`, `cut -c1-60`, `head -2` and `tail -n 1`, and one cut line was then used (the list of the callers of `resolveCliIdentity`, where the line of `trddgrep.mjs` 2029 arrived cut; those lines were read whole afterwards with `tldr body`). It also wrote snippets and commit messages with `cat > file <<'EOF'` into its scratch folder. A second worker of the same day (the probes of TRDD-XHHL29MP) did the same, by its review and its own report. So the cause is not one worker's: the rule is not held by the session that wrote it. Task 1 has to count the main session's own commands too.

## Notes

- 2026-12-26: rules 4 to 6 bind the main session too and cover a first look. The cause over several workers is not stated yet.
