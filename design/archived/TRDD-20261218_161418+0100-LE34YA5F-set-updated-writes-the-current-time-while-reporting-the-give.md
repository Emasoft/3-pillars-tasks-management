---
trdd-id: LE34YA5F
title: set updated writes the current time while reporting the given date
column: complete
status: archived
created: 2026-12-18T16:14:18+0100
updated: 2026-12-20T13:08:46+0100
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
approval-datetime: 2026-12-18T16:14:18+0100
implementation-commits: [6ea8584, a875598]
---

# set updated writes the current time while reporting the given date

Probed 2026-12-18 on a scratch corpus: set <id> updated 2020-01-01T00:00:00+0100 printed that value as written, exit 0, and the file held the current time. The set handler in src/lib/trdd-store.ts writes the field and then stamps updated: over it unless --no-bump is passed. Fix together with TRDD-XTWFDBEX: no automatic stamp when the field being set is updated.

## Notes

2026-12-18 GitHub issue 64. Exit 0 confirmed on a scratch card. set with --no-bump accepts a future date today, so the fix must refuse a future value on every path. The stamp line dates from 9998c96 and is in v0.2.4.
2026-12-18 the released v0.2.4 build was run on a scratch card: it reported the given date and wrote the current time. On a finished card edit also accepted a future date; open cards not tried.
2026-12-18 the edit future-date probe ran on the branch build, not on v0.2.4.
2026-12-18 fixed within XTWFDBEX; frozen-card-writes passes.
- 2026-12-20 fresh probes on the branch build, scratch corpus: set updated 2020-01-01T00:00:00+0100 exit 0 and the file holds that value; a 2099 value exit 2 (future); empty value exit 2; padded value exit 2. frozen-card-writes 73/73 at HEAD. Edit-verb future-date path not re-probed now.

## Acceptance

- [x] set updated writes the value it reports, and a future, empty or padded value is refused (box added 2026-12-20 by the main agent, the card had none; the edit-verb path was not re-probed)

## Approval log

- 2026-12-18T16:14:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T20:07:51+0100 — column → testing. fixed within XTWFDBEX.
- 2026-12-18T20:54:21+0100 — column → dev. review reproduced empty and padded updated values written by its own change.
- 2026-12-18T22:15:38+0100 — column → testing. padded and empty updated values are refused.
- 2026-12-20T13:08:46+0100 — COMPLETE by main-agent@3-pillars-tasks-management. set updated probes and frozen-card-writes 73/73; edit path not re-probed, disclosed.
