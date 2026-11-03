---
trdd-id: CZHZH4S4
title: the type-check skips the CLI scripts, nothing lints, nothing ties dist to src
column: todo
status: tasked
created: 2026-11-03T21:11:41+0100
updated: 2026-11-03T21:11:41+0100
current-owner: user
created-by: user
task-type: infra
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:41+0100
---

# the type-check skips the CLI scripts, nothing lints, nothing ties dist to src

tsconfig has allowJs without checkJs, so src/scripts/trddgrep.mjs (about 2000 lines, where B1, B2, B4 and B5 live) is never type-checked; no linter is configured; dist/ is tracked but nothing checks that a commit dist matches its src (no pre-commit check, no CI). Related: TRDD-HGBAMGGS (D4, 27 baseline errors).

## Done when
- [ ] checkJs (or // @ts-check) on src/scripts with its findings fixed or baselined
- [ ] a lint command
- [ ] a check that fails when dist differs from a fresh build
- [ ] package devDependencies argon2, bcryptjs, fast-json-patch, uuid verified used or removed

## Approval log

- 2026-11-03T21:11:41+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
