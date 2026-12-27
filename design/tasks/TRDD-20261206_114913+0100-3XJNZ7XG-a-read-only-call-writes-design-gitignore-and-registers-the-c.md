---
trdd-id: 3XJNZ7XG
title: A read-only call writes design gitignore and registers the corpus
column: backburner
status: tasked
created: 2026-12-06T11:49:13+0100
updated: 2026-12-27T14:18:15+0100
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
approval-datetime: 2026-12-06T11:49:13+0100
---

# A read-only call writes design gitignore and registers the corpus

Measured 2026-12-06 on a scratch copy of this corpus by a worker run with the plugin copy 0.2.4 under a redirected home folder; raw outputs are kept in the gitignored reports folder. One read-only board call (--porcelain --limit 0) on a copy that had no design/.gitignore created design/.gitignore (16 bytes, one index pattern); this was seen on one run. The same copy wrote the corpus into its registry file under the home folder. In the installed bundle the registry write is made for every command except help and env; the only redirect found is the HOME variable, and no flag or dedicated variable disabling it was found. The launcher copy did neither; it keeps its index in a cache folder under the home folder. Done when: a read-only call writes nothing into the project tree, or the write is documented as intended; and the registry write can be redirected or disabled without changing HOME, or the reason it cannot is documented.

## Approval log

- 2026-12-06T11:49:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Done when

- [ ] a read-only call writes nothing into the project tree, or the write is documented as intended
- [ ] the registry write can be redirected or disabled without changing HOME, or the reason is documented

## Notes

- 2026-12-07, main agent: correction. The source, src/lib/pillar/registry.ts, adds a corpus to the registry only when it is new, is a corpus root and lies outside the temporary folders. The when of the gitignore write is owned by TRDD-BSEHIYW7.
- 2026-12-07, main agent: --no-index is a read that writes nothing into the project tree. On a scratch corpus, with the 0.2.4 release and the working branch, the board, show, next, validate and a search left no file with --no-index; the board and show without it left design/.gitignore, and the working branch also the index file. The registry write is separate and stays.
2026-12-27: TRDD-BSEHIYW7, which owned the question when the ignore line is written, is cancelled. The line is written always; README.md, section on scopes, says so and tests/index-location-gaps.test.mjs holds it. That is the main agent's reading of an option that the USER accepted on 2026-10-24. The USER did not speak of a repository whose own tracked .gitignore covers the index already; there the line is not needed, and a wish to skip it would be a new TRDD.
