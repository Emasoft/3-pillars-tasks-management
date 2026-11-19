---
trdd-id: WAGFEZJW
title: stale comments in trdd-store.ts say the append verb passes create false to appendToSection
column: complete
status: archived
created: 2026-11-19T19:27:27+0100
updated: 2026-11-19T19:31:08+0100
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
approval-datetime: 2026-11-19T19:27:27+0100
implementation-commits: [58ddea3]
---

# stale comments in trdd-store.ts say the append verb passes create false to appendToSection

## Issue
Read by the main session 2026-11-19: the comment in appendToSection (src/lib/trdd-store.ts near line 606) says only the CLI append verb opts out by passing create: false, and the doc comment of appendTrddSection (near line 1817) says it defaults to create: false. The code differs: appendTrddSection refuses a missing heading itself (status 400) unless opts.create is set, and then always calls appendToSection with create: true, so appendToSection never receives create: false and its SectionNotFoundError branch is dead for every current caller.
## Task
Make both comments say what the code does, and decide whether the dead create: false branch of appendToSection stays (a library option) or goes.
## Acceptance
- [x] Both comments match the code; the decision on the dead branch is recorded here.

## Approval log

- 2026-11-19T19:27:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:28:46+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high
- 2026-11-19T19:28:49+0100 — column → testing by main-agent@3-pillars-tasks-management. 1 box met; both comments rewritten, typecheck exit 0, no tests run by rule
- 2026-11-19T19:31:08+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main read the diff: comment-only, repo-wide grep finds no create: false caller
- 2026-11-19T19:31:08+0100 — COMPLETE by main-agent@3-pillars-tasks-management. 58ddea3; box 1 met.

## Results (2026-11-19)

Done: two stale comments in src/lib/trdd-store.ts rewritten, comment lines only. appendToSection comment now lines 614-617; appendTrddSection doc paragraph now lines 1819-1821; #167 history kept. git diff -U0 shows only these two hunks, no code line changed. Decision: create: false branch of appendToSection KEPT (exported library option); no current caller passes it, its SectionNotFoundError branch is unused by them. Typecheck: npm --prefix R run typecheck exit 0, "0 baseline errors remain" (R/reports_dev/fast-worker/wagf/typecheck.txt). Not verified: no tests run (rule: pre-push only); no comment-wording review beyond the two hunks.
Follow-up (review findings): repo-wide grep -rn "create: false" src: only the two new comment lines match, no code caller (grep -rln appendToSection tests scripts: no match; eslint config has no max-len). appendTrddSection #167 paragraph reflowed, now lines 1819-1828 (not 1819-1821 as above); comment-only, git diff -U0 still comment-only. "pass --create" matches trdd-store.ts line 1856 and comment line 616. Typecheck rerun: exit 0, "0 baseline errors remain" (R/reports_dev/fast-worker/wagf/typecheck-2.txt). Not verified: tests not run (rule). Process note: the card moves todo to dev to testing ran after the work, not before it, as the review says.
Follow-up 2: the claim is now scoped "in this repo". grep -rn "create: false|create:false" over the repo, *.ts *.mjs *.js *.tsx, excluding node_modules dist reports_dev .git: no caller; hits are only trdd-store.ts comment lines 615/616/1821 and the same stale comment in the agent worktrees under .claude/worktrees/agent-a75e7acefc8b918e8, agent-ad58c4fcd536bed1b, agent-a43b3f5ecf3a3466f (lines 615 and 1832, not edited: outside scope). grep -rniE "opts out|opt out|create ?= ?false" src: no other wording. Comment 614-617 and the #167 paragraph (now 1819-1822) reflowed; diff is comment-only. Typecheck rerun exit 0, "0 baseline errors remain" (R/reports_dev/fast-worker/wagf/typecheck-3.txt). Not verified: tests not run (rule).
