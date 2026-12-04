---
trdd-id: E5TV4T47
title: Freeze the trddgrep machine contracts the janitor consumes
column: complete
status: archived
created: 2026-11-04T11:09:15+0100
updated: 2026-12-04T21:13:51+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T11:09:15+0100
parent-trdd: 53GAE0MO
implementation-commits: [4f5c7cc]
---

# Freeze the trddgrep machine contracts the janitor consumes

## Done when

- [x] 1. trddgrep, prrdgrep and specgrep --version print exactly 3-pillars-tasks-management <version> and exit 0, the version embedded at build time from .claude-plugin/plugin.json
- [x] 2. trddgrep --porcelain with no pattern prints one TAB row per card (path, id, column, zone, title), no ANSI, column order pinned by a test
- [x] 3. trddgrep show <id> --json prints one JSON object with a pinned key set (id, path, column, zone, title, frontmatter, blocked-by, npt, eht, implementation-commits, state)
- [x] 4. unknown frontmatter keys (ticket-*) survive set and move byte-for-byte; move proposal to planned moves the file to design/tasks/, proposal to refused keeps it in design/proposals/
- [x] 5. the author tokens that move --approver and new --author user write are recorded and pinned by a test
- [x] 6. measured: which LOCAL corpus trddgrep reads from a linked git worktree (the worktree own or the main checkout), with evidence
- [x] 7. the board sort comment says ties keep the order the cards arrive in (walk or index)

## Approval log

- 2026-11-04T11:09:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T11:26:43+0100 — column → human_review by main-agent@3-pillars-tasks-management. 4f5c7cc freezes the contracts; boxes met; open review points under Implementation
- 2026-12-04T21:13:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. re-verified this turn: tests/janitor-contracts.test.mjs 9/9 pass exit 0 covers acceptance boxes 1-4.

## Implementation

- 2026-11-04 4f5c7cc: --version on the three tools, the bare --porcelain listing of every zone, and show <id> --json, pinned by tests/janitor-contracts.test.mjs (5 tests). Correction to its message ("each neuter-proven"): three assertions were not neuter-proven (the zone-then-path sort, the move-zone checks of test 4, frontmatter.created staying a string). Open from the review, for a follow-up card: show --json frontmatter carries js-yaml typed values (numbers, possible Dates), not the text as written; npt and eht go through refList, which may mangle a non-local ref; --version answers only when it is the sole argument. Measured: from a linked worktree trddgrep reads the worktree own .claude/local corpus, the janitor reads the main checkout one.
- 2026-11-04 TRDD-7UVVT1Q8 revision (uncommitted at writing): FINAL show --json frontmatter shape — the untyped parse (js-yaml 3.15.2 safeLoad with FAILSAFE_SCHEMA through gray-matter's own block, after the same language-fence refusal as the typed parse): every scalar is a string (quotes decoded, a number or a date stays its text), a sequence is an array, a mapping an object at any depth, comments dropped; a bare key: is null (the one non-string scalar), key: ~ is the string ~ and key: null the string null; a non-mapping top level exits 2. blocked-by, npt and eht keep file order, a well-formed local ref normalized to its 8-char id, anything else (gh:, cross-project, decision:, a malformed local ref such as TRDD-12) as written, never null. This supersedes the as-written-text shape of cec3340.
- Note (TRDD-7UVVT1Q8 S6, 2026-11-04): show --json blocked-by, npt and eht share one rule — a local ref is normalized only when it normalizes to a well-formed id (8 base36 chars, optional v1 -NPT-/-EHT- slug); a malformed local ref, in blocked-by too, is kept as written. The check is an inline regex in src/scripts/trddgrep.mjs: no exported TRDD id validator exists in src/lib to reuse.
- Note (TRDD-7UVVT1Q8 S7, 2026-11-04, accepted): show --json frontmatter comes from a second read of the file (parseFrontmatterUntyped), so an edit landing between the two reads can make frontmatter disagree with column, title and the blocked-by/npt/eht arrays of the same output. Accepted: a reader is not under the document lock.

## Addendum 2026-11-04 (adc0da0, 8WYTUN2F)

Box 2's "one TAB row per card" now reads "one TAB row per card whose frontmatter parses; a card that does not parse is omitted, named on stderr, and the listing exits 3 (partial answer); every byte of stdout reaches a pipe, unless the reader closes early, which ends the run with exit 141". Caller rule: output waits for its reader, so read stdout and stderr together, with a timeout.
