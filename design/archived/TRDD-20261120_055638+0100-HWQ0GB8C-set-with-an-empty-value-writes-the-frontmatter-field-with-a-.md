---
trdd-id: HWQ0GB8C
title: set with an empty value writes the frontmatter field with a trailing space
column: complete
status: archived
created: 2026-11-20T05:56:38+0100
updated: 2026-12-26T09:16:40+0100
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
approval-datetime: 2026-11-20T05:56:38+0100
implementation-commits: [cc66ec1e]
---

# set with an empty value writes the frontmatter field with a trailing space

## Issue
`trddgrep set <id> <field> ""` writes `<field>: ` with a trailing space, by the probe of the TRDD-QZCMPB3C worker on a scratch corpus (2026-11-20). An archive as-is of a card that already holds such a line keeps it. The TRDD rules forbid trailing whitespace on a frontmatter data line. TRDD-QZCMPB3C fixed only the clear-blocker paths (a9e83db) and left setFrontmatterField (src/lib/trdd-store.ts) unchanged on purpose.
## Task
Read setFrontmatterField and the set verb. Decide: write `<field>:` with no trailing space, or refuse an empty value and name the removal path. Fix it at the root, with a WHY comment naming this card and a test.
## Acceptance
- [x] `set <id> <field> ""` leaves no frontmatter line ending in whitespace, and a test covers it.

## Approval log

- 2026-11-20T05:56:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:16:40+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Notes

2026-11-20 main agent: correction to the archived TRDD-QZCMPB3C Notes line. a9e83db does not repair the empty `pre-block-column: ` line of TRDD-VA8SPL2P at its close: both removals run only when a card leaves blocked (inside `if (clearBlockedBy)` in advanceColumn and archiveTrdd, src/lib/trdd-store.ts), and VA8SPL2P left blocked in 0fd24f4. VA8SPL2P is now blocked on TRDD-IYUI457P, which rewrote that line to its column; the clear that follows removes it.
- 2026-12-26: a header line written by set holds no space at its end, with an empty value and with one that ends in a space.
