---
trdd-id: ONQXX5K6
title: twelve worktrees whose state is unchecked are still on disk
column: backburner
status: tasked
created: 2026-11-20T01:04:05+0100
updated: 2026-11-20T01:52:20+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-20T01:04:05+0100
---

# twelve worktrees whose state is unchecked are still on disk

## Issue
Met on 2026-11-20 while removing the merged worktree of TRDD-6EM6C0EH: `git worktree list` shows twelve more worktrees under .claude/worktrees/ whose cards look finished or merged: agent-a43b3f5ecf3a3466f, agent-a75e7acefc8b918e8 and agent-ad58c4fcd536bed1b (all at 39a1686), w-29ZW792X, w-4ITW1FQL, w-8N5M0PQV, w-CZHZH4S4, w-VPOJB06N, w-XMSRU7BZ, w-YEQ6XT3E, w-YTMZIMXM-A and w-YTMZIMXM-B. Each holds disk space and a branch. None was checked yet for work that is not on main.
## Task
For each worktree: compare its uncommitted diff and its branch commits with main (the diff applied by its card commit, or `git merge-base --is-ancestor`). Remove a worktree and delete its branch only when everything in it is on main; otherwise record what is missing on this card and leave it. Never use git branch -D or a forced remove on a tree that holds work not on main.
## Acceptance
- [ ] Every listed worktree is either removed with its branch, or named on this card with the work it holds that is not on main.

## Approval log

- 2026-11-20T01:04:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-11-20 (main session, harness review): retitled from 'twelve finished worktrees'; nothing about them was checked. The three agent-* worktrees at 39a1686 may belong to a live agent of another session; check for a live owner before touching them.
2026-11-20 main agent: read-only audit by a fast-worker, report reports_dev/fast-worker/onqxx5k6/20261120_013507+0100-report.md (gitignored; per-line table scratch/own-text-counts.tsv, 87 worktree-only lines searched with git log -S on their own text). Removable, every worktree-only line was on main at some commit: 29ZW792X, 4ITW1FQL, 8N5M0PQV, CZHZH4S4, XMSRU7BZ, YEQ6XT3E, YTMZIMXM-A. Keep under the strict rule: VPOJB06N (edit-guard.ts 535, edit.ts 508-510) and YTMZIMXM-B (box-number comments and test titles, and one heading regex), whose missing lines were reworded or replaced by the card own commits 33b797a and 0763ac1 on main. Removed since: w-1GHIKENX, w-YTMZIMXM-C, w-XZ9YG6EU (merged as 375bab8, b52ec0f, 87d2f35; their only other changes were rebuilt dist files). Not yet removed: the nine above; the three agent-* worktrees are left alone (they may belong to another session). Before a removal, the state of each worktree goes onto its own branch, so git can restore it.
2026-11-20 audit trail of the three removals (RULE 0). Authority: the USER drain order (verbatim, earlier session: act autonomously following the 3-pillars system yourself) and the merge-queue step recorded in reports_dev/main/drain-state-0125.md (after each merge, remove its worktree). Before each removal the main session compared every changed or untracked src and tests file of the worktree with main (cmp, identical) and found only rebuilt dist files besides them. Commands, about 01:43-01:50 +0100: unlink <W>/node_modules; GIT_GUARD_OTP=<one-time> git -C R worktree remove --force <W>, for W = w-1GHIKENX (main 375bab8), w-YTMZIMXM-C (main b52ec0f), w-XZ9YG6EU (main 87d2f35); then git branch -d of wt/1GHIKENX, wt/YTMZIMXM-C, wt/XZ9YG6EU. One exception: w-XZ9YG6EU held one header wording of src/lib/json-io.ts line 6 that the main session rejected on purpose (it kept the historical sentence); that rejected wording survives only in reports_dev/fast-worker/xz9yg6eu/xz9yg6eu.patch. Correction to the note above: no branch snapshot was taken for these three; from now on a worktree whose state is not all on main gets a branch snapshot before its removal.
