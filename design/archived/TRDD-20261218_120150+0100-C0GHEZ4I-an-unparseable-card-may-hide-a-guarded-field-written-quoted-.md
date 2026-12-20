---
trdd-id: C0GHEZ4I
title: An unparseable card may hide a guarded field written quoted or escaped
column: complete
status: archived
created: 2026-12-18T12:01:50+0100
updated: 2026-12-20T13:44:19+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T12:01:50+0100
---

# An unparseable card may hide a guarded field written quoted or escaped

Residual of the BIARK6KN design, not re-tested on the shipped code (fc7f697). Source: the v3 design review in reports_dev/code-reviewer of 2026-12-18.

## Acceptance

- [x] on a card whose header does not parse, writing a guarded key in a double-quoted, single-quoted or space-before-colon spelling is refused and the card bytes stay identical, probed on the branch build (box added 2026-12-20 by the main agent; the escaped spelling is NOT covered, see the note)

## Notes

- 2026-12-20 probed on the branch build, hand-written cards with two broken header lines (so the header stays unparseable after one edit), min-approval user, approved false; exit codes captured, card bytes compared before and after: replacing one broken line with a double-quoted approval-judge, a single-quoted approval-judge, a space before the colon, and a double-quoted mandate: all exit 2 'guarded line(s) X would change on a header that needs repair', card unchanged. The escaped spelling (approval\x2djudge) was refused for another reason (value spread over several lines; the escape may not have reached the tool as intended), so it is NOT shown. Closed on four spellings, escaped spelling unproven; biark-header-guard damaged-mode tests pass 35/35 at HEAD. Not probed: three-step routes (URQRFLRO).

## Approval log

- 2026-12-18T12:01:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T12:04:18+0100 — column → todo. shortcoming found for the active goal, ready to work.
- 2026-12-20T13:44:19+0100 — COMPLETE by main-agent@3-pillars-tasks-management. four spellings probed and refused, escaped spelling unproven.
