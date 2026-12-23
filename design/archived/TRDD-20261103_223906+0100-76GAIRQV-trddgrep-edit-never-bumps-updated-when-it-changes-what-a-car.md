---
trdd-id: 76GAIRQV
title: trddgrep edit never bumps updated when it changes what a card asserts
column: complete
status: archived
created: 2026-11-03T22:39:06+0100
updated: 2026-12-03T12:02:10+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T22:39:06+0100
implementation-commits: [169bbdf]
---

# trddgrep edit never bumps updated when it changes what a card asserts

## Approval log

- 2026-11-03T22:39:06+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T03:17:43+0100 — column → todo. 169bbdf: boxes met (230/230 tests); review pending
- 2026-11-04T03:17:43+0100 — column → dev. 169bbdf: boxes met (230/230 tests); review pending
- 2026-11-04T03:17:43+0100 — column → testing. 169bbdf: boxes met (230/230 tests); review pending
- 2026-11-04T03:17:43+0100 — column → ai_review. 169bbdf: boxes met (230/230 tests); review pending
- 2026-11-04T03:19:13+0100 — column → human_review. AI review done: 169bbdf, no defect confirmed; waiting for the USER, with the no-updated refusal question
- 2026-12-03T12:02:10+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column human_review).

## Finding

Measured 2026-11-03 at 0fff3dc on a scratch copy: trddgrep edit YTMZIMXM --at-line <title line> --expect <title> --replace "<title> x" exits 0 and leaves updated: unchanged. TRDD rule 7 says an edit that changes what a card asserts bumps updated: and a mechanical repair does not; set, append and check-box bump by default with --no-bump to opt out, and edit accepts --no-bump as a no-op. edit is the line-level compare-and-swap shared with prrdgrep and specgrep and by design writes only the lines named, so this is a decision, not only a fix. Actual staleness so far is probably small: most batches also ran append or set on the same card.

## Done when

- [x] decide: edit bumps updated: by default on a TRDD card (--no-bump opts out, like set, append and check-box), or stays raw and the help says so
- [x] if it bumps: the bump is written under the same lock as the edit, and an --at-line that targets updated: itself is handled
- [x] prrdgrep and specgrep edit unchanged (no updated: field), checked
- [x] a test for each, each with a mutation
Decided 2026-11-03 under the USER directive "fix all the tools issues.": edit bumps updated: by default on a TRDD card, --no-bump opts out, like set, append and check-box (rule 7 is the default reading; the 0fff3dc caller sweep found no scripted trddgrep edit call); the USER can reverse this.
169bbdf (2026-11-04): edit bumps updated: inside replaceAtLines' lock, as a derived edit in the same compare-and-swap and single write (updatedBumpEdits, src/lib/trdd-store.ts), with the same setFrontmatterField and isoLocal format as set. --no-bump skips it, and an edit that changes no byte does not bump.
- Box 2 decision: when the caller's edit targets updated: itself (or turns a frontmatter line into one), the caller's value wins and there is no extra bump.
- Also new: a card with no updated: field is refused (exit 2) unless --no-bump, because inserting the field would shift the caller's lines.
- Only trddgrep passes the hook; prrdgrep and specgrep edit are unchanged.
- 6 tests with mutations; 3 old comparand tests now pass --no-bump (reports_dev/smart-worker/20261104_031337+0100-76gairqv-edit-bump.md). Orchestrator run: 230/230, typecheck 27 baseline.
Review of 169bbdf (2026-11-04):
- refuted: a multi-line replace above updated: cannot shift the bump, because replaceAtLines rebuilds from the original lines (src/lib/pillar/edit.ts:347-355);
- checked: no rule in ~/.claude/rules or rules-reference still says edit is raw;
- noted, untested: an expect-blank edit whose replacement is also blank still bumps, and a CRLF card may get an updated: line without its CR;
- accepted risk: a later edit --expect on the updated: line must re-read, because the bump changed it;
- USER question: should edit refuse a card with no updated: field unless --no-bump (the default taken, reversible).
- note: the card sat in backburner while 169bbdf was written; the todo, dev, testing and ai_review entries of 03:17:43 are a same-instant catch-up.
