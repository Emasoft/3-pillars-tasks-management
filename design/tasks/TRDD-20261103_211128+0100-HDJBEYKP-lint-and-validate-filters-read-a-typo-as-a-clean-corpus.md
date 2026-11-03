---
trdd-id: HDJBEYKP
title: lint and validate filters read a typo as a clean corpus
column: todo
status: tasked
created: 2026-11-03T21:11:28+0100
updated: 2026-11-03T21:11:28+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:28+0100
---

# lint and validate filters read a typo as a clean corpus

`--min-severity toString` (or constructor, __proto__) passes an `in` check (src/scripts/trddgrep.mjs:332-345) and filters out every finding: `lint` printed "no findings match the filter", exit 0, on a corpus with 1 error (CLI-proved). `--rule NO-SUCH-RULE` does the same (:338-345, CLI-proved).

## Done when
- [ ] an unknown --min-severity value exits 2 naming the valid values (Object.hasOwn)
- [ ] an unknown --rule code exits 2 listing the valid codes
- [ ] a test per flag, each with a neuter

## Approval log

- 2026-11-03T21:11:28+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
