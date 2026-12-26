---
trdd-id: P9GXNDD6
title: The common rules for workers do not say whether a heredoc piped into fastedit create is a forbidden heredoc
column: complete
status: archived
created: 2026-11-18T13:18:40+0100
updated: 2026-12-26T05:49:52+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:18:40+0100
implementation-commits: [ccc10f95]
---

# The common rules for workers do not say whether a heredoc piped into fastedit create is a forbidden heredoc

## Issue

From the same review and report (TRDD-7GHP3BID, 2026-11-18): the worker created a tracked file with `cat <<'EOF' | fastedit create <path>`. Rule 4 of `docs_dev/worker-common-rules.md` forbids a heredoc into a repository file; the user's rule on fastedit names content on stdin as the way to create a file. The two can be read against each other, the reviewer called it "arguably" a breach, and the worker said the same. The main session itself hit the neighbouring case on the same day: `fastedit create` has no flag for literal content, and content that begins with `@` may be read as a path.

## Task

State in rule 4 which forms are allowed for creating a file (content on stdin from a heredoc: allowed or not; `--content`; a snippet file) and what to do with content that begins with `@`, after trying each form once on a scratch file.

## Acceptance

- [x] Rule 4 names the allowed forms, each tried once.

## Approval log

- 2026-11-18T13:18:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:49:52+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## The main session's own use (2026-11-18)

The main session writes its spec and batch files under `docs_dev/` with the Write tool and its commit messages and snippets in its scratch folder with `printf` or a heredoc, although the user's rule names `fastedit` for every write. `fastedit create` was tried for a spec once on 2026-11-18 with the flag `--snippet-is-literal`, which `create` does not accept (`--content` alone was not tried), and a spec begins with `@@`, which a content argument may read as a path. The rule to be written here has to cover the main session too.

## Notes

- 2026-12-26: rule 4 of docs/worker-common-rules.md names the forms; each was tried twice on scratch files, by the builder and by the checker.
