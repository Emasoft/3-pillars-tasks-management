---
trdd-id: COME41V8
title: Card PRRD and spec frontmatter must never execute code
column: complete
status: archived
created: 2026-11-04T11:26:50+0100
updated: 2026-12-25T19:10:56+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T11:26:50+0100
parent-trdd: 53GAE0MO
---

# Card PRRD and spec frontmatter must never execute code

- [x] An opening fence line that is not exactly --- (after stripping a leading UTF-8 BOM and trailing spaces/tabs/CR) is refused before gray-matter runs, as a parse error naming the path and the language
- [x] Every gray-matter call in src goes through one parse function
- [x] Second lock: gray-matter engines javascript, js, coffee, coffeescript and cson are overridden with functions that throw; the no-cache behaviour is kept
- [x] The gray-matter-nocache.ts comment no longer names the missing tests/unit/gray-matter-nocache.test.ts
- [x] A WHY comment at the change cites this card
- [x] tests/frontmatter-no-exec.test.mjs covers ---js, --- js, ---javascript, ---coffee and BOM+---js in tasks, proposals and archived across board, show, lint, next, --porcelain and show --json with and without the index, plus prrdgrep, prrdgrep lint and specgrep, asserting no marker and the bad file named
- [x] The test fails against the build before the fix (marker printed)
- [x] Build exits 0, the full test suite passes, typecheck reports 27 baseline errors

## Evidence

- 2026-12-25: the only import of gray-matter is in src/lib/gray-matter-nocache.ts, its engines for code throw, and tests/frontmatter-no-exec.test.mjs passes for all four tools.

## Approval log

- 2026-11-04T11:26:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:10:56+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
