---
trdd-id: LGAAA3IQ
title: the USER says how golden rule G86.3 is to be read
column: backburner
status: tasked
created: 2026-12-26T16:56:12+0100
updated: 2026-12-26T17:30:11+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T16:56:12+0100
---

# the USER says how golden rule G86.3 is to be read

Taken over from the notes of TRDD-YRYQDIQK, which is archived. Step 20 of the TRDD rule reads golden rule G86.3 so that the review of a design happens in the column design_ai_review. The rule itself says that a TRDD leaves the column design only after the review. Only the USER may say which reading holds.

TRDD-YRYQDIQK and TRDD-SN2U1GIM were closed on the Linux job of commit dfaa00c. That job as a whole was red: eslint refused one needless escape, while the Node suite and the tests of the mods passed in it. The result of the run after it is to be written here.

## Acceptance

- [ ] the answer of the USER stands here in their words, and step 20 of the rule matches it
- [x] the result of GitHub's run on 3837643 stands here

## Notes

2026-12-26, a correction to TRDD-W2NFHTI3, which is archived: the note says that a second run of the probe was right ten times of ten too. There were two runs, and the answer of one of them was lost behind the last line that a stop hook asked for, so only one run counts. The commands were tried with real ids and a text file in place of the ones that the session wrote; specgrep found no clause for its words in the small project and none in this one, which is a correct answer.
2026-12-26: GitHub's run on 3837643 passed all 16 checks. One group for macOS had been cancelled, because no machine was free for 15 minutes, and passed when it was started again.

## Approval log

- 2026-12-26T16:56:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
