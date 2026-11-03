---
trdd-id: FVOUTRK6
title: a PRRD rule spans only its declaration line so its continuation lines are unguarded
column: backburner
status: tasked
created: 2026-11-03T23:17:06+0100
updated: 2026-11-03T23:34:13+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T23:17:06+0100
---

# a PRRD rule spans only its declaration line so its continuation lines are unguarded

## Approval log

- 2026-11-03T23:17:06+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Finding

From the QC1CPVQ5 investigation (reports_dev/smart-worker/20261103_230650+0100-prrdgrep-add-rule.md): a PRRD record text is its declaration line only (src/lib/pillar/store.ts:260-269), so a change to a continuation line of a multi-line rule needs no version bump, and edit --at-line can touch a line the named rule does not own. Live PRRDs have multi-line rules (a golden rule spanning 27 lines with a blank line).

## Done when

- [ ] decide with the 3-pillars spec owner: one-line rules (lint flags continuation lines) or a record that spans to the next declaration, heading or ---
- [ ] under the chosen grammar, the version check covers the whole record and edit --at-line outside it is refused
- [ ] show, search, lint and specgrep keep working (tests), and a note paragraph is not absorbed into a rule
- [ ] a change to a continuation line of a GOLDEN rule needs --user (today the golden check reads only the declaration ids of the changed line)
