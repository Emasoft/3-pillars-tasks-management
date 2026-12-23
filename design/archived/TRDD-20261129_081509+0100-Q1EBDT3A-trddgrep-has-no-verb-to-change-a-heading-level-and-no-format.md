---
trdd-id: Q1EBDT3A
title: trddgrep has no verb to change a heading level and no format-only repair for an archived card
column: complete
status: archived
created: 2026-11-29T08:15:09+0100
updated: 2026-12-03T07:58:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T08:15:09+0100
implementation-commits: [3f456e1]
---

# trddgrep has no verb to change a heading level and no format-only repair for an archived card

From GitHub issue #19 (https://github.com/Emasoft/3-pillars-tasks-management/issues/19); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: overlaps TRDD-3ADY4QB5 (same USER question: may any verb write a frozen archived card); see also TRDD-BL10B7PS.
- 2026-12-03T07:58:41+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Acceptance

- [x] `new --body` refuses a body whose first non-blank line is a top-level `# ` heading (MD025), with a message naming the rule (commit 3f456e1).
- [x] Format-only repair of an archived card: stays closed by owner decision ("Keep the freeze", 2026-12-03), so no verb writes a frozen archived card.

## Notes

2026-12-03: the creation-side half of GitHub issue #19 is fixed. The archived-card repair half (a heading-level change on a frozen card) was declined by the owner earlier in this session: keep the freeze.
