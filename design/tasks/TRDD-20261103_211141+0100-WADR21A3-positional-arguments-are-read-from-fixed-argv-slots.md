---
trdd-id: WADR21A3
title: positional arguments are read from fixed argv slots
column: todo
status: tasked
created: 2026-11-03T21:11:41+0100
updated: 2026-11-03T21:11:41+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:41+0100
---

# positional arguments are read from fixed argv slots

`fix --dry-run <id>` reads --dry-run as the id (:485-490), `edit --no-bump <id>` reads --no-bump as the id (:1192-1200), `move`/`archive` take positionals from fixed indexes (:1478-1497, :1624-1631); `fix --path` compares with path.resolve instead of the realpath (:488-496); `--design-body`/`--no-design-body` are silently ignored on write verbs instead of refused (all CLI-proved, all loud except the last).

## Done when
- [ ] flags may precede or follow positionals for fix, edit, move and archive
- [ ] fix --path matches a symlinked spelling
- [ ] the body-scope flags are refused on write verbs
- [ ] a test per verb

## Approval log

- 2026-11-03T21:11:41+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
