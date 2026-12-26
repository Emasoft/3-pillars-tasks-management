---
trdd-id: NDDBVR45
title: The shipped rule calls a LOCAL card gitignored with no entry needed and the LOCAL design root is not ignored here
column: complete
status: archived
created: 2026-11-18T09:07:26+0100
updated: 2026-12-25T19:11:36+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T09:07:26+0100
---

# The shipped rule calls a LOCAL card gitignored with no entry needed and the LOCAL design root is not ignored here

## Issue

`rules/trdd-design-tasks.md` step 1 gives the LOCAL root as `<project-root>/.claude/local/design/`, "gitignored, never committed", and says "LOCAL/USER need no entry". On 2026-11-18, in this repository, `git check-ignore -v .claude/local/design/tasks/x.md` printed nothing and exited 1, and the only line of `.gitignore` that names `.claude` is `/.claude-plugin/types/`. So a LOCAL card written here would show as untracked, one `git add` by name away from a commit. Not checked: whether a global ignore file covers the path on another machine, and whether any tool of this plugin writes the entry.

## Task

Find what is meant to ignore the LOCAL root (a tool, an installer step, a global ignore), then make the rule text and the behaviour agree: either something writes the entry, or the rule says the project must add it. Seven cards about one machine, one session or the tools of other projects (TRDD-OBG5M6I8, TRDD-579VP8ZQ, TRDD-1OTE1F6C, TRDD-T8J0OPV3, TRDD-G1MMHWKA, TRDD-YQ4UQ93R, TRDD-0B2P5NBC), and every later card of that kind, wait in PROJECT scope for this.

## Acceptance

- [x] In a fresh repository a LOCAL card is ignored by git without a manual step, or the rule names the manual step; a test or a command shows it.

## Evidence

- 2026-12-25: git check-ignore names .gitignore line 30 (/.claude/) for a LOCAL card here; prrdgrep init --scope local writes the line in another repository, held by tests/prrd-init.test.mjs.

## Approval log

- 2026-11-18T09:07:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:11:36+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
