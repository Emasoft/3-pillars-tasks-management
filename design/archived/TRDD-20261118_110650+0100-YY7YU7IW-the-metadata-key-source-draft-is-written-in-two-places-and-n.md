---
trdd-id: YY7YU7IW
title: The metadata key source-draft is written in two places and no test ties them
column: complete
status: archived
created: 2026-11-18T11:06:50+0100
updated: 2026-12-26T08:05:52+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:06:50+0100
implementation-commits: [7ff973b6]
---

# The metadata key source-draft is written in two places and no test ties them

## Issue

Met while building increment 1 of the converter (TRDD-WYTB5TM5, commit 08aa602). The key under which a rule of the PRRD names the draft it came from is written twice: `PRRD_META_SOURCE_KEY = 'source-draft'` in `src/lib/pillar/kinds.ts` line 334 (read by `prrdgrep add` in `src/lib/pillar/cli.ts` lines 731 to 774, where a rule with the same text and the same value of this key is not added a second time) and `SOURCE_DRAFT_KEY = 'source-draft'` in `hooks/requirements-converter/logic.ts` line 302 (written by the converter). Both lines read by the main session on 2026-11-18. By the builder's report and by the comment at line 36 of that file a hooks module cannot import from `src/` (the loader limit itself was not checked by the main session; no file under `hooks/` imports from `src/` today), so the second is a copy; a comment at line 300 says the two must stay equal, and nothing checks it. By the builder's report the pattern of the trailing brace group and the pattern of a rule id are restated in the hooks file in the same way; the main session did not compare those two. If one side is renamed, the converter writes a key that prrdgrep does not read, and no test goes red.

## Task

One test that reads both files and fails when the two key strings differ; the same for the brace-group pattern and the id pattern if they are indeed restated. Or one generated constants file that both sides read, if the mod loader allows it.

## Acceptance

- [x] A test goes red when `SOURCE_DRAFT_KEY` and `PRRD_META_SOURCE_KEY` differ.
- [x] The two patterns are either shown to be restated and tied by a test, or shown not to be restated.

## Notes

- 2026-12-26: tests/converter-constants.test.mjs bundles both files and compares the key, the rule ids and the trailing group in braces. The one difference is on purpose and pinned: the converter takes at most 9 digits a part, since an id goes out as a name of at most 64 characters.

## Approval log

- 2026-11-18T11:06:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:05:52+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
