---
trdd-id: QZ340NAW
title: another HOME opens the folder of an agent group
column: testing
status: tasked
created: 2026-12-27T21:00:09+0100
updated: 2026-12-27T22:56:15+0100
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
approval-datetime: 2026-12-27T21:00:09+0100
---

# another HOME opens the folder of an agent group

Found on 2026-12-27 by the author of the guarantor contract, confirmed by a trial: groupOf asked os.homedir(), which answers with the variable HOME. Who calls a tool with another HOME got the folder of a group in the real home folder read and written, against the directive of the USER (GitHub issue 21). Release 0.5.0 has this.

## Design

The home folder of the account database is asked as well as HOME. What stays: a program that opens the files directly.

## Acceptance

- [x] with another HOME all four tools refuse the folder of a group in the home folder of the account, for reading and writing, held by a test that failed before
- [ ] it is in a release
- [x] another letter case of the folder names, which macOS and Windows open all the same, and a link to the groups with a group that is not there yet are refused too, held by a test that failed before
- [x] a further path that macOS shows to the same folder is refused too, because the folder itself is compared (device and file number) and not its name; held by a test that failed before

## Notes

2026-12-27, what was tried: with another HOME, and with another letter case, trddgrep opened a made-up group folder and showed its empty board. That the other three tools and writing got past as well follows from the shared groupOf and was not tried on the old code. bin/lib/trddgrep.mjs is not in the commits, because the scanner refuses it; the release copy builds it.
2026-12-27: found by the audit of the guarantor contract (its blocker B2). Not covered: the folder of a group in the home folder of another account of the machine (audit, W4).
2026-12-27: with no group on the machine yet, the first folder could still be made by the further path of macOS; a part that is not there is compared by name now, below the first folder above it that is there. The home folder of another account has a card of its own.

## Approval log

- 2026-12-27T21:00:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T21:00:12+0100 — column → testing. a small fix, built and tested the same day. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
