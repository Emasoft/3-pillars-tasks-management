---
trdd-id: 4CMN5E0B
title: Save requirement drafts to the design folder of their project
column: design
status: tasked
created: 2026-11-18T01:05:25+0100
updated: 2026-11-18T05:41:55+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T01:05:25+0100
parent-trdd: N1WOZXB3
blocked-by: []
pre-block-column: 
derived: true
derived-kind: npt
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null); f=$(find "$root/design" -type f -name "*-SODNXZNY-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "^column:" "$f"; fi'
blocker-holds-if: not-match:^column:\s*(complete|completed|published|live|superseded)$
---

# Save requirement drafts to the design folder of their project

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 2 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

Nothing is built yet. UNBLOCKED on 2026-11-18: step 1 (the port, TRDD-SODNXZNY) is built and committed as 0d8bcc0, and this step changes that committed code; it needs no live load to be designed, built and tested with single test files. The wiring of the port waits for the USER and holds only a live run. DESIGNED on 2026-11-18: the answers are in the section "Design answers (2026-11-18)" at the end of this card; where it differs from the sections above, it wins. NEXT ACTION: the build, one increment per dispatch, by the mods-expert-developer agent, from a brief written by symbol name (increment 1 first: the pure folder rule and its tests in logic.ts). CEILING of this card before the USER's live load: the acceptance boxes "lands in ... and nowhere else" and "Type-check and lint" can be met against test stubs only; six points can only be seen live (listed in the Design answers). The fields `blocker-probe` and `blocker-holds-if` of this card still name TRDD-SODNXZNY; they are left by the override and are inert while `blocked-by` is empty (`trddgrep next` lists this card as workable, read on 2026-11-18).

## Task

Change where the ported requirements-drafts mod saves a draft: from `~/.claude/requirements-drafts/` to `<project>/design/requirements-drafts/`. The list skill, the search skill and the duplicate check of the mod read from the new folder.

USER order (2026-11-18, quoted whole in TRDD-N1WOZXB3): "so it will always save the requirements into the design folder as requirements drafts", and "saved into the design/requirements-drafts/ folder."

## Design questions (answered before any file is written)

1. How the project root is found (the draft already records `project-root` and `repo`), and what happens in a session with no project root. Proposed, not taken: the draft is refused with a message that names the reason; nothing is written to the old folder.
2. A project without a `design/` folder: the folder is created on the first save. A project that is not a git repository: the same.
3. A draft found only in the old folder: it is not read by the ported mod. Moving the old drafts is step 7.
4. (added 2026-11-18, deferred here by question 4 of TRDD-SODNXZNY) What becomes of `drafts.py`, its two skills and the `REQUIREMENTS_DRAFTS_DIR` override, once the machine-wide folder that the project filter of `drafts.py` exists for is gone.
PROBE (2026-11-18, by the main session, before any design): draft files under `design/requirements-drafts/` are not picked up by this plugin's tools. Two throwaway corpora, equal but for that folder (two drafts in the format of `renderDraft`, one whose text held a `trdd-id:` line, a `column:` line, a rule line with a block and a GOLDEN heading), each with one card and one PRRD. The output of each run was the same on both: the bundles of this plugin, without the index: `trddgrep` validate, lint, board, two searches; `prrdgrep` list, lint, one search; with the index, under a throwaway home: `trddgrep` validate, lint, board, next, roots, one search, index-verify; the tools on PATH (another implementation), without the index: `trddgrep` validate, lint, one search; `prrdgrep` list, lint. NOT PROBED: `specgrep` on a corpus that holds a spec document (this repository has none to copy; every run reported no records), the tools on PATH with the index, the detectors of the janitor.

## Constraints

- The folder is git-tracked and is pushed with the repository. The mod redacts secret shapes; it does not redact paths, names or email addresses. A draft is never staged or committed by the mod. The first save in a project says so to the user once.
- A draft file that already exists is never overwritten.
- Every function keeps its on/off switch, and the debug log stays redacted of secrets. No MCP server.
- A test writes only to a temporary folder. Tests are run as single files.

## Acceptance

- [x] The design questions are answered in this card. (the section "Design answers (2026-11-18)"; answered from source and type reading, not from a run; six points are live only)
- [ ] A saved draft lands in `design/requirements-drafts/` of the project the message was sent in, and nowhere else.
- [ ] The list skill, the search skill and the duplicate check read the new folder.
- [ ] Nothing is staged or committed by a save.
- [ ] The tests of the changed behaviour pass, run as single files.
- [ ] Type-check and lint of this repository report no new finding.

## Approval log

- 2026-11-18T01:05:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:05:28+0100 — column → blocked. waits for step 1, the port of the mod (TRDD-SODNXZNY)
- 2026-11-18T05:11:07+0100 — column → design. step 1 (TRDD-SODNXZNY) is built and committed as 0d8bcc0; this step changes that committed code and needs no live load; the wiring of the port waits for the USER and holds only a live run Cleared blocked-by (--clear-blocker override).

## Notes for the design consult (2026-11-18)

* THE CONSULT AGENT AND THE PLUGIN RELOAD (2026-11-18): the design of this step continues the consult with the mods-expert-developer agent that answered the converter contract (recorded on TRDD-4JWNJQEE, the line "CONVERTER CONTRACT CONSULT"); in the session that ran it the agent could be continued with its context when this line was written; that was not tried again after that session's context was compacted. The janitor asked twice in that session for a plugin reload (the update of llm-externalizer to 14.7.0) and the main session deferred it both times. Reason: the janitor's own reload skill says, with a measurement of 2026-08-29, that a reload can drop the agents of plugins it did not rescan from the session's registry, and the mods-expert-developer agent is needed for this step. That loss was not measured in this session. Consequence, true on 2026-11-18 and stale after the next reload or restart of that session: its `llm-ext` on PATH is the older version, and the released 14.7.0 is called by its absolute path in the plugin cache. The reload is run once the consult of this step has returned.

## Design answers (2026-11-18)

* SOURCE: a read-only consult of the mods-expert-developer agent on 2026-11-18, from source reading at commit f9133ee (nothing run, loaded or saved; its report stays on the authoring machine; a second worker re-checks its line citations, so this section names symbols, not lines). READ WHOLE by the main session after it: `saveDraft` and the helpers above it in hooks/requirements-drafts/register.ts, and in logic.ts the draft id, `draftsWithHash`, `existingDraft`, `draftProjectRoot`, `draftIsComplete`, the scope helpers, `renderDraft`; drafts.py up to the project filter of `run`.
* ANSWER 1, the project root. One rule for the mod and for drafts.py; "base" is the folder that gets `design/requirements-drafts/`. In a repository: the repository root (`$.session.repo().root`), also when the session started in a subfolder. In a linked worktree: the MAIN working tree (what the generated types say that value is; default U1 below). A repository whose top is the home folder: the session root (`$.session.root()`), as today. No repository: the session root. A base that is the home folder (compared by real path), a filesystem root, or empty is NO PROJECT: the save is refused with one toast that names the reason, nothing is written, the old folder is not touched. The values the types promise for Desktop, a submodule and a session with no folder are not documented: live only.
* ANSWER 2, creating the folders. No new call: by the generated types `$.fs.write` creates the file and its directories, and the code relies on that today (nothing creates the old folder). A project that is not a repository gets the same write under the session root; the first-save notice then leaves out the sentence about git. That one write creates both levels is live only.
* ANSWER 3, the old folder. After the change no code builds the old path, so nothing reads it. The path is built in one place (`saveDraft`, from the constant `DRAFTS_SUBDIR` of logic.ts) and used three times there (the listing, the read of a same-hash file, the write); the script builds it in `drafts_dir()`; the rest are a footprint reason line, test constants and the texts of the two SKILL.md. Moving old drafts stays step 7.
* ANSWER 4, drafts.py and its skills. KEPT, both skills too. The script reads `<base>/design/requirements-drafts` with the same base rule (the first `worktree` line of `git worktree list --porcelain`, so a subfolder and a linked worktree read the folder the mod writes; today's `git rev-parse --show-toplevel` would read another folder in a worktree). The filter on the stored `project-root` is removed (the folder is the project; a draft pushed from another clone names another path and would be hidden), and with it `--all` and the `project` column; `--project PATH` names the project whose folder is read. `REQUIREMENTS_DRAFTS_DIR` stays: every Python test reaches the script through it. "Folder not found" stays exit 2 and is now the normal state before the first save. COST: Python stays a prerequisite of the two skills; the base rule exists in TypeScript and in Python, held together by one parity test; no list of the drafts of every project at once; of the 27 Python tests the consult counts 12 that only drop `--all`, 11 that change or go, 4 that stay, 3 added (its count, being re-checked). NOT TAKEN: delete the script and give the agent a native tool (it needs a new tool, which is question D1 of TRDD-SODNXZNY).
* THE FIRST-SAVE NOTICE. State: one key in `$.store` (this plugin's own store under the configuration folder, no file and no dot folder in the project), named by a hash of the real path of the base. Shown as one transcript line through the masked log (`$.ui.log`), after the usual saved toast: it names the folder, says that the design folder is meant to be tracked and pushed, that the mod never stages or commits a draft, and that secret shapes are masked while paths, names and e-mail addresses in the message are not. Order: write, toast, read the key, show, set the key; a store call that fails does not fail the save. Limits: per machine and per plugin, and two sessions can both tell (the store is not atomic).
* NEVER STAGED, NEVER OVERWRITTEN. By the consult's search, no file under hooks/ calls a process, and the draft has one write; the move adds none. The overwrite guard covers the names listed before the write; a file that another session writes between the listing and the write is not covered, and `$.fs` has no create-only write. One `$.fs.exists` on the target right before the write narrows that window and does not close it.
* DEFAULTS TAKEN by the main session on 2026-11-18, each reversible, each open to the USER. FIRST FOR THE USER, because increment 1 builds the folder rule on them and both differ from what the USER's words suggest: U7 (the home folder is refused, while the USER wrote "it will always save") and U1 (a worktree session puts an untracked file into the main checkout, on whatever branch that checkout holds); then U4. U1, linked worktree: the main working tree's folder (a linked worktree is short-lived; the draft outlives it). Known difference: this plugin's tools take `<working folder>/design` when no `--design-dir` is passed (by their rule text, not read in source for this), so in a worktree session they read the worktree's design folder while the drafts go to the main tree's. U2, absolute paths in a pushed file: the keys `project-root` and `repo` stay in the frontmatter and both values are written empty; the file's own place says the project. Checked in source by the main session: `draftIsComplete` and the script's `parse` look only at the end line, so an empty value does not make a draft incomplete; `session` is the value of `$.session.id()`, not a path; the only readers of a stored `project-root` are the scope helpers of the mod (unused after increment 2) and the filter and the `project` column of drafts.py (both removed in increment 4), by a search of hooks/requirements-drafts and the two skill folders, and drafts.py was read whole. A pushed path cannot be taken back, an empty value can be filled later. U3, a project with no design folder and no git: the folder is created (the USER's order). U4, the home rule by real path: every save calls `$.fs.stat`, and a refused stat fails the save with a toast and a log line. This overturns a ruling recorded in the comment of `saveDraft` ("coordinator decision after the 2b review, 2026-10-24": a save with nothing to compare must not depend on `$.fs.stat`); it was a coordinator's ruling, not the USER's. Its concern still holds and is accepted as the cost of the real-path rule: a hook that refuses `$.fs.stat` now blocks every save, loudly. What changed is that every save now decides a folder, so no save has "nothing to compare". U4 needs the USER. The other option, comparison by spelling with no stat, would write into `~/design/` when the home folder is reached through a link. U5, a switch for the notice: none; it is part of each of the three save functions and a switch would only hide a disclosure (the USER's rule says every function has a switch, so this is a question). U6, `--all`: removed. U7, the home folder: refused, although the USER wrote "it will always save"; the alternative is a folder `~/design/`.
* THE PREMISE of the unblock, CONFIRMED by the consult with limits: the mod tests answer every `$` call of the save from stubs and record a write as an object, never a file; the Python tests write under a temporary folder. ONLY LIVE: what the session values answer on Desktop, in a linked worktree, in a submodule, after a directory change and with no folder; that one write creates both folder levels, and its error when `design` is a file; whether a hook of another plugin or a permission rule refuses a write inside the project; how the transcript line and the toast look on both surfaces; the type-check of hooks/ with this plugin's own generated types; the footprint line as `claude plugin validate` prints it on a staged copy.
* PROBE by the main session (2026-11-18, two throwaway folders, the tools on PATH and this plugin's bundles, without the index): with no design folder every command exits 2 ("no TRDD corpus"). With a design folder that holds only `requirements-drafts/` and one draft: `trddgrep` prints an empty board (exit 0, "0 open cards"), `next` exits 0 with "NOTHING IS READY — every open card waits on another" (misleading for an empty corpus), `validate` and `lint` exit 2 ("scanned 0 TRDDs ... refusing to certify a corpus it never read"); `prrdgrep` and `specgrep` exit 2 (no PRRD, no spec corpus). No file was written by the runs. So the first save in a project without a design folder turns "no corpus" into an empty board. Not probed: the janitor's detectors, the index.
* BUILD PLAN, five increments, each built, checked with its single test files on a staged copy, and committed by the main session before the next. (1) logic.ts, additions only: the constant for the new folder, the pure folder rule (base, folder or refusal), the store key and the notice text, with their tests. (2) `saveDraft`, its wiring tests and the footprint, one commit: the new folder, the duplicate check by folder (every complete file with the hash is this project's), the exists check before the write, the notice, the empty `project-root` and `repo`; the old constant goes. (3) the code that increment 2 leaves unused (the scope helpers, `draftProjectRoot`, `frontmatterValue`): NOT before the design of step 7 says whether moving the old drafts reads their `project-root` with these helpers. (4) drafts.py, the two SKILL.md and the Python tests. (5) this card: the differences from the port pin with their reasons, the probes. Not changed: hooks/hooks.json (no `modules` line), the switches, the draft id and file name, the end line, the redactor, the commands, the eight frontmatter keys and their order.
