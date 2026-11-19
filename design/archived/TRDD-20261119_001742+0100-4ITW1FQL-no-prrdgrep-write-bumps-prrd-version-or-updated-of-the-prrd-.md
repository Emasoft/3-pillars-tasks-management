---
trdd-id: 4ITW1FQL
title: no prrdgrep write bumps prrd-version or updated of the PRRD though the reference says every edit bumps them
column: complete
status: archived
created: 2026-11-19T00:17:42+0100
updated: 2026-11-19T21:52:24+0100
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
approval-datetime: 2026-11-19T00:17:42+0100
implementation-commits: [958cd85]
---

# no prrdgrep write bumps prrd-version or updated of the PRRD though the reference says every edit bumps them

## Issue
Measured on a scratch corpus made by `prrdgrep init` in the session scratchpad, 2026-11-19, main session: after two adds, a delete, a letter flip and a revise, the frontmatter still held `prrd-version: 0.1` and the `updated:` time of `init`. `rules/references/prrd-design-rules-full.md` line 40 says `prrd-version` is bumped on every edit and line 344 tells the editor to bump it and update `updated:`; whether `edit` can reach a frontmatter line was not tested.
Correction (2026-11-19): the frontmatter was read twice, after three adds, and after four adds, two deletes, one blank-line removal, one letter flip and one revise (plus a refused flip and a refused revise); both times `prrd-version: 0.1` and the `updated:` of `init`. The worker of TRDD-PE8YA3Z1 measured the same in its own scratch corpus.
## Task
Decide who bumps them (the tool on each write, or the editor with a documented verb), make the code and the reference agree, and test it.
## Acceptance
- [x] After any write, prrd-version and updated are what the reference says.

## Approval log

- 2026-11-19T00:17:42+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:51:38+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku high
- 2026-11-19T21:52:23+0100 — column → testing by main-agent@3-pillars-tasks-management. 13 test files run alone, 503 of 503 pass (worker report v3, captures re-grepped by the main session)
- 2026-11-19T21:52:23+0100 — column → ai_review by main-agent@3-pillars-tasks-management. the main session read the merged src, test and reference diff; the deviations from the pins are recorded as Decision amendments (a) to (h)
- 2026-11-19T21:52:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. committed 958cd85; build, check:dist and typecheck exit 0; smoke shows prrd-version 0.2 after one add.

## Results (2026-11-19)

BLOCKED by fast-worker (haiku high); no source, test or reference file changed. Verified on the HEAD build (R/dist/prrdgrep.mjs) in a scratch PRRD at R/reports_dev/fast-worker/4itw/corpus: after add S1.1 and edit S1.1 to S1.2 (the edit needs the version bump, or it is refused), the file-level prrd-version stays 0.1 and updated stays the init stamp 2026-11-19T19:52:02+0100, while the rule-level updated of S1.2 is stamped 2026-11-19T19:52:08+0100. Source: the literal prrd-version appears only at R/src/lib/pillar/prrd-init.ts:118 (grep of R/src/lib/pillar/*.ts; edit hooks not audited, so this is not a claim that no code path bumps it).
Two readings, both in R/rules/references/prrd-design-rules-full.md: (A) line 40 says prrd-version is bumped on EVERY edit (no prrdgrep write does it today); (B) the section 0 table at line 355 says the editor bumps prrd-version and updated by hand. Reading B is possible: prrdgrep edit S1.2 --at-line 2 --expect 'prrd-version: 0.1' --replace 'prrd-version: 0.2' exits 0 in the scratch. The reference does not say which wins, and the card says Decide who bumps them. QUESTION for the USER or main agent: tool on each write (A), or editor via a documented verb (B)? fast-worker did not choose and changed no code.
Not verified: whether A or B covers non-edit writes (set, add, delete, letter flip); the section 0 mirrors; tests (none written: the choice decides the expected values); the three existing test files and npm run typecheck (not run, nothing changed). Card left in dev, not moved to testing, no box ticked.
Correction (review of the same day): line 40 of R/rules/references/prrd-design-rules-full.md states the invariant (prrd-version bumped on EVERY edit) and names no actor. The actor is named only in the section 0 table, row 355 (section 0 starts at line 351): Edit first. Bump prrd-version. Update updated. By hand. The card cites line 344; the editor-bump text is at 355 in the current file. Source grep: the literal prrd-version appears only at R/src/lib/pillar/prrd-init.ts:118 across R/src/lib/pillar/*.ts. Measured only for add and edit on the HEAD build; set, delete and letter flip were not tried. Design question, not a finding: does the line 40 invariant hold by the tool on each write, or is it the editor by hand per row 355?
Measured on the scratch PRRD (HEAD build, prrd-version 0.2 after the manual bump, updated stamped at init 2026-11-19T19:52:02+0100): set S1.2 updated (rule-level) leaves both file fields unchanged; letter flip S1.2 to G1.2 via edit --user leaves both unchanged; removal of S3.1 via edit --replace empty --allow-empty-replace leaves both unchanged; add S4.1 leaves both unchanged. So add, edit, set, flip and removal do not move the file-level fields. Reference context: line 40 (prrd-version 1.42 example, bumped on EVERY edit) and line 355 (Edit first. Bump prrd-version) both sit inside a markdown example block that opens at line 38 and at line 350, and both already carry the annotation no prrdgrep write bumps either today (TRDD-4ITW1FQL). So reference and code agree on today's behaviour; the open question is only the actor. The section 0 heading at line 51 is the real section; the line 351 copy is inside the template.
Superseded in part by the paragraph above: the line 355 actor text and the line 40 text both sit inside markdown example blocks (lines 38 and 350-358), so the reference names no normative actor. The paragraph calling line 355 the editor assignment is withdrawn for that reason.
Main agent ~21:05: re-dispatched now that CCBU7HOP is committed (458078b). Worker (haiku high) in worktree .claude/worktrees/w-4ITW1FQL on branch wt/4ITW1FQL builds the ## Decision exactly; tests first, failing against the unbuilt dist.

## Decision (main agent, 2026-11-19)

Ruled by the main agent: no golden rule covers the file-level stamps (G34.1 and G35.1 are per rule), so this is a plugin design call. The TOOL bumps both fields, in the same locked write as the change. Source: rules/references/prrd-design-rules-full.md lines 382-383, normative text outside any code block: "The initial PRRD starts with prrd-version `0.1` (no rules yet). First rule add bumps to `0.2`; first golden-rule add bumps to `1.0`." The add itself is what bumps; the acceptance says "after any write"; and this repo PRRD (62 golden rules at prrd-version 0.1, updated of 2026-11-18) is what a by-hand rule produces. Same shape as the trddgrep updated bump (src/lib/trdd-store.ts updatedBumpEdits, TRDD-76GAIRQV).
Scheme, nothing added to the text: every prrdgrep write that changes a byte of PRRD.md (add, edit, set, letter flip, removal, init --upgrade) sets the frontmatter updated: to the time of the write and raises prrd-version. If the major is 0 and the file holds at least one golden rule after the write, the version becomes 1.0. Otherwise the minor rises by 1 (0.9 to 0.10, 1.41 to 1.42) and the major is unchanged, also after every golden rule is removed. Checked against the three texts: init 0.1, first silver add 0.2, first golden add 1.0, example 1.42.
Pinned details: (1) integer arithmetic on the raw line, never a parsed YAML value (unquoted 1.10 is the float 1.1 to js-yaml); keep the quotes and a trailing CR. (2) One clock value per write: the file-level updated equals the rule-level updated that the same write stamps. (3) A refused write, and a write that changes no byte, bump nothing. (4) A caller edit that targets the prrd-version or updated line, or rewrites a frontmatter line into one, keeps the caller value for that field and gets no bump of it (as TRDD-76GAIRQV box (b)). (5) A PRRD with no prrd-version line, no updated line, or a malformed version (not digits.digits, quotes allowed) refuses the write with a hint to run prrdgrep init --upgrade, and nothing is written; init --upgrade adds each missing line (prrd-version right after the opening fence, updated right after prrd-version), the version taking the value the scheme gives a 0.1 PRRD for that write. (6) One shared function used by every PRRD write path, beside recordRaiseEdits in src/lib/pillar/cli.ts. (7) This repo PRRD heals on its next write (0.1 with golden rules becomes 1.0); no hand repair.
Reference text to change: delete the two annotations "no prrdgrep write bumps ... today (TRDD-4ITW1FQL)" (lines 40 and 355); line 355 says prrdgrep bumps both on every write; lines 382-383 state the whole scheme once, with the caveat that a hand edit in a text editor bumps nothing. Supersedes TRDD-EC1W6B06 (the updated half of the same question). The implementation dispatch waits for TRDD-CCBU7HOP to land: its worker has uncommitted changes in tests/prrd-add-edit.test.mjs, a file this change must edit.

## Decision amendments (2026-11-19)

Main agent, after reading the worker report reports_dev/cheap-worker/4itw/20261119_212203+0100-report.md and the src diff. These rulings amend the Decision above; the source and tests follow them.
(a) Pin 5 vs a zero-byte PRRD: a PRRD with no prrd-version line, a zero-byte file included, refuses add with the init --upgrade hint; after init --upgrade the add lands. The old test that added to a zero-byte PRRD is reversed.
(b) Pin 5 vs pin 4, which conflict for a malformed prrd-version: an edit that TARGETS that line keeps the caller value and is not refused, so the line stays repairable by edit; every other write on such a file is refused. init --upgrade adds missing lines only and does not repair a malformed one; its hint names edit --at-line for that case. This narrows pin 5.
(c) Existing byte-exact tests: after a successful write they compare through an unbump helper that asserts prrd-version rose and updated moved, then restores the fixture values; the exact stamp values are pinned by the new tests in prrd-add-edit and prrd-init. Refused writes still compare raw bytes.
(d) The prrd-meta-block fixture swaps its project: line for an updated: line, so every pinned line number stays. No reader of the PRRD project: key was found in src, tests, skills or scripts (worker grep; markdown and dist not searched).
(e) When highest-rule-number is missing together with prrd-version or updated:, init --upgrade inserts it in the same block after updated:, because insertLines inserts at one index. A missing record alone keeps its old place before the closing fence.
(f) "Golden after the write" counts every declaration line, fenced ones included, the same loop add numbers by and the pre-write gate counts.
(g) set --no-bump skips only the rule-level updated; the file-level prrd-version and updated: still move, since --no-bump names the rule field and the file changed.
(h) Known gaps accepted: an edit that turns line 1 into a ---js fence on a PRRD lacking both stamp lines is refused with the init --upgrade hint, not the fence message (still refused, bytes unchanged); a BOM before the opening fence reads as no frontmatter (unchanged behaviour).
