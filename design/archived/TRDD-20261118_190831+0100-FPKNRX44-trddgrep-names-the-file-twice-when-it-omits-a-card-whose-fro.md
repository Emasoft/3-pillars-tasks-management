---
trdd-id: FPKNRX44
title: trddgrep names the file twice when it omits a card whose frontmatter does not parse
column: complete
status: archived
created: 2026-11-18T19:08:31+0100
updated: 2026-12-26T09:15:53+0100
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
approval-datetime: 2026-11-18T19:08:31+0100
implementation-commits: [cc66ec1e]
---

# trddgrep names the file twice when it omits a card whose frontmatter does not parse

## Issue
`trddgrep next` on a design dir with an unparseable card prints on stderr, for example: `trddgrep: YG6X0VSZ omitted — frontmatter does not parse: <path> — missed comma … ^` and, for a language fence, `… does not parse: <path> — frontmatter fence names a language (yaml); only a bare --- is allowed — <path>`: the path appears twice, because the message of `parseFrontmatter` (`src/lib/gray-matter-nocache.ts`) already ends with ` — <file>` and the omission line (`omit` in `src/scripts/trddgrep.mjs`) adds the path again. Seen by the main session on 2026-11-18 on the copy `reports_dev/sonnet-worker/k94/design-copy` (`reports_dev/sonnet-worker/k94b/next-cli-final.err`). The YAML-error message does not carry the suffix, so the two kinds of error print differently.
## Task
Print the path once on every omission line, whatever the kind of parse error; check the other verbs that name unparsed cards (show, board, search, why) the same way.
## Acceptance
- [x] A test of each verb that names an unparsed card shows the path exactly once, for a fence refusal and for a YAML error.

## Notes

- 2026-12-26: each verb names the file once, for a refused fence and for a YAML error. A write verb that refuses a YAML error names the TRDD and the repair command, not the file.

## Approval log

- 2026-11-18T19:08:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:15:53+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
