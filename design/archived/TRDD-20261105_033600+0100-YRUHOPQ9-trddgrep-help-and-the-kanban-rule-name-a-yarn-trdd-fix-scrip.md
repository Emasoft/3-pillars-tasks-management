---
trdd-id: YRUHOPQ9
title: trddgrep help and the kanban rule name a yarn trdd fix script that does not exist
column: complete
status: archived
created: 2026-11-05T03:36:00+0100
updated: 2026-12-26T05:49:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:00+0100
implementation-commits: [ccc10f95]
---

# trddgrep help and the kanban rule name a yarn trdd fix script that does not exist

Item 1 (staging list v4, 2026-11-04, bugfix). The help prints "Repair of the mechanically-derivable findings: yarn trdd:fix" (src/scripts/trddgrep.mjs:2375; orch-read). package.json has no trdd:fix script (orch-read, grep). The installed user rule ~/.claude/rules/governance-trdd-kanban.md says the same (orch-read). This repo ships no file named governance-trdd-kanban* (orch-read); whether that is D7 is INFERRED. Batch fixCorpus skips parse-error cards (trdd-doctor.ts:2031; orch-read). Proposed: add an npm script, or drop the claim; the help says yarn while the project runs npm.

## Acceptance

- [x] no text of src, bin, docs or rules names a yarn script that package.json does not have

## Notes

- 2026-12-26: the help had lost the claim before; the last comments that named the scripts and two texts that named pillars:lint are corrected.

## Approval log

- 2026-11-05T03:36:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:49:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
