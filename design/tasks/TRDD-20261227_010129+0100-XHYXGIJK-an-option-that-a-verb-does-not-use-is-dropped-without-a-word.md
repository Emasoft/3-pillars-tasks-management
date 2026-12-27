---
trdd-id: XHYXGIJK
title: an option that a verb does not use is dropped without a word
column: backburner
status: tasked
created: 2026-12-27T01:01:29+0100
updated: 2026-12-27T01:01:29+0100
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
approval-datetime: 2026-12-27T01:01:29+0100
---

# an option that a verb does not use is dropped without a word

Left by TRDD-YTMZIMXM (2026-12-27): next and board take --min-severity and --rule, most verbs --limit, the write verbs, cat and env --porcelain, and prrdgrep and specgrep a few of their own; each is taken off the line and dropped, so a mistyped call answers another question than the one asked. The table src/lib/pillar/verb-options.ts now says which verb has which option.

## Acceptance

- [ ] every option that the table does not give to the verb is refused in one place, with exit 2 and the verbs that have it, held by a test over all verbs and options of the three tools
- [ ] what other programs send today keeps working: the calls in docs/trddgrep-contract-notes-for-consumers.md and in tests/janitor-contracts.test.mjs pass, and the change is named in the notes
- [ ] specgrep reads its own table and not the one of prrdgrep

## Approval log

- 2026-12-27T01:01:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
