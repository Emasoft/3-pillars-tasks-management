---
trdd-id: 1GHIKENX
title: specgrep cannot edit a spec that holds no indexed record
column: complete
status: archived
created: 2026-11-19T14:07:43+0100
updated: 2026-11-20T01:41:10+0100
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
approval-datetime: 2026-11-19T14:07:43+0100
parent-trdd: 5NB3TGXU
derived: true
derived-kind: npt
implementation-commits: [375bab8]
---

# specgrep cannot edit a spec that holds no indexed record

## Issue
Found on 2026-11-19 while preparing TRDD-5NB3TGXU, with this repo build dist/specgrep.mjs. specgrep edit takes a record id (specgrep edit <id> [--at-line N] --expect X --replace Y), and specgrep indexes no record in design/specs/3p-guarantor-contract-v1.md: 51 of its lines start with **3P-GC- (bold), and none starts with the id in backticks, so specgrep --design-dir design prints no spec records. The specgrep help forbids hand edits of a spec (an editor, sed, a heredoc, a redirection) and says to file a missing verb as a TRDD. So no supported tool can write the format fix of TRDD-5NB3TGXU, nor any edit to a spec that holds no declaration the grammar reads.
Measured on 2026-11-19 by the main agent with dist/specgrep.mjs: specgrep show 3P-GC-01 exits 1, and specgrep edit 3P-GC-01 --at-line 66 --expect NO-SUCH-TEXT-XYZ --replace x exits 1; both print: no spec record "3P-GC-01" under design/specs. The --expect of the edit was chosen so that nothing could be written even if the id had resolved. specgrep with no argument exits 1 with: no spec records under design/specs.

## Task
Give specgrep a supported way to edit a spec document that holds no indexed record, under the same document lock, staleness guard and pre-write gate as edit <id>, or choose another route; record the choice and its reason here.

## Acceptance
- [x] A spec with no indexed record can be edited through specgrep, and the write takes the document lock and passes the staleness guard and the pre-write gate.
- [x] A test covers it and fails on the code before the change.
- [x] The specgrep help names the new form.

## Approval log

- 2026-11-19T14:07:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T00:39:34+0100 — column → design by main-agent@3-pillars-tasks-management. design recorded on the card; one worker in worktree w-1GHIKENX.
- 2026-11-20T00:39:34+0100 — column → todo by main-agent@3-pillars-tasks-management. design recorded on the card; one worker in worktree w-1GHIKENX.
- 2026-11-20T00:39:35+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. design recorded on the card; one worker in worktree w-1GHIKENX.
- 2026-11-20T00:39:35+0100 — column → plan by main-agent@3-pillars-tasks-management. design recorded on the card; one worker in worktree w-1GHIKENX.
- 2026-11-20T00:39:36+0100 — column → dispatch by main-agent@3-pillars-tasks-management. design recorded on the card; one worker in worktree w-1GHIKENX.
- 2026-11-20T00:39:36+0100 — column → dev by main-agent@3-pillars-tasks-management. design recorded on the card; one worker in worktree w-1GHIKENX.
- 2026-11-20T01:41:10+0100 — COMPLETE by main-agent@3-pillars-tasks-management. edit --path landed in 375bab8 with 18 tests; all three acceptance boxes checked by the main session.

## Carried from TRDD-ZZ2TKYCP (2026-11-19)

Same gap as TRDD-ZZ2TKYCP (superseded by this card). Its extra items: answer the llm-externalizer session with this card's id and the outcome (their spec decision D6, their TRDD-ZTO9K8EK); and check whether prrdgrep has the same gap on a PRRD with no rule ids. Also blocks TRDD-F7EU6NKX: the multiscope plan holds no specgrep record (its 3P-CPY rules are list items, not line-leading backtick clauses).

## Design (2026-11-20)

Chosen route, main session: `specgrep edit --path <document> --at-line N --expect X --replace Y`, and the same on prrdgrep. --path names a document of the tool's own kind inside the resolved corpus (compared by realpath against the documents the corpus walk lists); anything else exits 2 with nothing written. With --path every edit must carry --at-line, because there is no record line to default to. The write is the same replaceAtLines call as edit <id>: the document lock key of the file, the per-line compare-and-swap, the pre-write gate with the language-fence refusal, and on a PRRD the prrdRecordEdits hook (record and file stamps). --path together with an id exits 2. Why this route: it adds no second write path, and it also covers the PRRD lines no rule id can address (frontmatter, prose), the gap carried from TRDD-ZZ2TKYCP. Rejected: indexing bold 3P-GC- lines as records, which changes the spec grammar and is TRDD-5NB3TGXU's decision, not this card's.

## Notes

2026-11-20 CORRECTION (main session): the moves through verify_assumptions and plan on 2026-11-20 recorded no assumption check and no plan file; they were bookkeeping before dispatch. Checked before dispatch: the Issue measurements are the main agent's of 2026-11-19, and runPillarEdit and the edit flag parse in src/lib/pillar/cli.ts were read on 2026-11-20. The plan is the Design section plus the worker brief; the worker's fail-before test is the first check of the rest.
2026-11-20 (main session): merge order. TRDD-MMWHLVN5 also edits src/lib/pillar/cli.ts (the golden add refusal string only). This card's patch merges into main first; MMWHLVN5's patch is re-applied after it, then dist is rebuilt.
2026-11-20 (main session): the worker's ENOENT skip in documentAtPath (a hardening the decided route did not ask for) is ACCEPTED. Reason: without it a valid --path edit fails with exit 2 when a sibling document listed before the target disappears between the walk and its realpath read; with it only ENOENT is skipped and every other error is rethrown. Limit: both of its tests fake the race with a preload stub on realpathSync (NODE_OPTIONS --require); the real race was never reproduced.

## Result (2026-11-20)

375bab8: prrdgrep and specgrep `edit --path <document> --at-line N --expect X --replace Y` write a document with no indexed record through the same replaceAtLines call as an id (document lock key from the walk path, expect compare, pre-write gate with the fence gate); the shared help of both CLIs names the form. tests/pillar-edit-path.test.mjs: 18/18 in the main checkout, 0/18 on HEAD (worker fail-before run). The ENOENT skip in documentAtPath is covered by two preload-stub tests only; both fail with the catch removed (worker mutation run, reports_dev/fast-worker/1ghikenx/mutant-no-catch.txt). Main checkout: typecheck 0, check:dist 0, prrd-add-edit 54/54. Worker, same source: write-verbs-parse-error 106/106, prrd-promote-demote 16/16, positional-args 30/30. Full suite not run; it runs before the push.
