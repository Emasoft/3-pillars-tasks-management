---
trdd-id: NUXOGD66
title: the index catches a same-size edit that keeps the mtime of a dirty card
column: blocked
status: tasked
created: 2026-12-07T09:35:56+0100
updated: 2026-12-19T10:21:17+0100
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
approval-datetime: 2026-12-07T09:35:56+0100
npt: []
relevant-rules: [81, 82, 83, 84]
blocked-by: [ST0OLEZ4]
pre-block-column: backburner
blocker-probe: grep -cE '^column:[[:space:]]+(complete|completed|published|live|superseded|cancelled)$' design/tasks/TRDD-20261207_093600+0100-ST0OLEZ4-the-trddgrep-index-lives-outside-the-design-folder.md
blocker-holds-if: not-match:^[1-9]
---

# the index catches a same-size edit that keeps the mtime of a dirty card

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. src/lib/pillar/freshness.ts:152-171 identifies a dirty, untracked or non-repo file by stat size and mtime-ns only. Reproduced: a same-size edit with the mtime restored (touch -r) on a dirty tracked card gives a stale why from the index while --no-index is right. Fix: a content hash, or ctime and inode, in the stat identity.

## Notes

- NPT ST0OLEZ4: both change the index; the identity is reworked after the index moves. By the audit report, untested: skip-worktree and assume-unchanged files, forward and detached checkout, cp -p, rsync -a and tar restores. Line numbers on these gap cards come from the audit report; re-read each before fixing.
- 2026-12-07 main agent: TRDD-ST0OLEZ4 moved from npt to blocked-by. As an npt it gave TRDD-ST0OLEZ4 two parents (lint GRAPH-TWO-PARENTS); this card waits on it, so by golden rule 83 it sits in blocked.
## Approval log

- 2026-12-07T09:35:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T14:13:07+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
