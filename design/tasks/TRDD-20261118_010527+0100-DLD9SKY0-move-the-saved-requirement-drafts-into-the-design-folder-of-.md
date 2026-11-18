---
trdd-id: DLD9SKY0
title: Move the saved requirement drafts into the design folder of their project
column: blocked
status: tasked
created: 2026-11-18T01:05:27+0100
updated: 2026-11-18T10:44:38+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T01:05:27+0100
parent-trdd: N1WOZXB3
blocked-by: [4CMN5E0B]
pre-block-column: design
derived: true
derived-kind: eht
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null); f=$(find "$root/design" -type f -name "*-4CMN5E0B-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "^column:" "$f"; fi'
blocker-holds-if: not-match:^column:\s*(complete|completed|published|live|superseded)$
implementation-commits: [e623d97, b21381e]
---

# Move the saved requirement drafts into the design folder of their project

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 7 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

THE MOVER IS BUILT AND COMMITTED (e623d97, 2026-11-18) and was NOT RUN on the real folder: `skills/mods-requirements-drafts-list/scripts/move_old_drafts.py`, plan only by default, `--apply` to move, with 15 tests; the commit message holds what the main session checked (one guard, the read-back compare after the write, has no test). NEXT ACTION, both parts wait for the USER: switch off the mod that still writes to the old folder (the installed mods-expert-developer plugin), then say the word for the run; the main session then runs the plan (no `--apply`) and shows the table before anything moves. Open for the USER: a draft whose recorded root no longer exists (a deleted worktree) stays in the old folder and is reported; the frontmatter is moved unchanged. The column of this card says `blocked` by step 2, whose folder rule is committed (9827711); it is corrected with the next move of this card.

## Task

Move the drafts already saved under `~/.claude/requirements-drafts/` into the `design/requirements-drafts/` folder of their project of provenance.

USER order (2026-11-18): "the existing requirement drafts can be moved in each respective project of provenience, and saved into the design/requirements-drafts/ folder."

## Facts read on 2026-11-18

- 118 drafts in 16 project roots were counted, while the folder was still receiving drafts.
- Each draft records its `project-root` in its frontmatter, as a JSON string.

## Rules

- The mod that writes to the old folder is switched off first, so no new draft lands there during the move.
- The drafts are listed again at run time; the count above is not used.
- `project-root` is decoded as JSON, the way `drafts.py` does.
- Each draft is copied, then compared byte for byte with its original.
- A file that already exists at the destination is never overwritten; it is reported.
- The originals are kept in a dated folder beside the old location until the USER confirms their removal.
- Nothing is staged or committed in any project.
- The moved drafts hold whatever the redaction of secret shapes did not cover (paths, names, email addresses), and the destination folders are git-tracked.

## Defaults for three roots, each open to a USER veto

- A root that is a git repository with no design folder (one draft): a new `design/requirements-drafts/` folder is made.
- A root that is not a git repository and has no design folder (two drafts): the same.
- The one draft whose root is a samples folder of the mods-expert-developer repository is a test sample of the mod (it begins "Requirement test one") and stays where it is.

## Acceptance

- [ ] Every draft listed at run time is at its destination and is byte-identical to its original, or is reported with the reason it was not moved.
- [ ] No file at a destination was overwritten.
- [ ] The ported mod lists a moved draft as a draft of its project.
- [ ] The originals are in the dated folder, and their removal waits for the USER.
- [ ] No project has a staged or committed change from the move.

## Approval log

- 2026-11-18T01:05:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:05:32+0100 — column → blocked. waits for step 2, the new save destination (TRDD-4CMN5E0B)

## Notes from the step 2 design (2026-11-18)

* PROPOSED FOR THIS STEP (TRDD-4CMN5E0B, section "Design answers (2026-11-18)", default U2 of the main session, open to the USER): a draft in `design/requirements-drafts/` is pushed with the repository, so step 2 writes the frontmatter values `project-root` and `repo` empty. The old drafts carry absolute local paths in those two values; PROPOSED, following U2 and open to the USER like it: moving them into a project folder empties the two values on the move, after the project of provenance was read from them. That changes the frontmatter of a saved draft (not its message text), which the USER's order for this step ("can be moved") does not mention, so it is asked before it is done. The helpers that read a stored `project-root` in the mod (`draftProjectRoot`, `frontmatterValue`, the scope helpers) are kept until the design of this step says whether it uses them; step 2 would otherwise delete them as unused.
* DESIGNED AND DISPATCHED by the main session on 2026-11-18, after increment 4 of step 2 (commit 9827711) settled the folder and the base rule: the mover is a Python script beside the list script (`skills/mods-requirements-drafts-list/scripts/move_old_drafts.py`) that imports the decoding and the base rule from `drafts.py`, so it needs none of the mod's TypeScript helpers and increment 3 of step 2 may remove them. Plan only by default, `--apply` to move; the base of a recorded root is the main working tree of its repository; a draft is copied with exclusive create, compared byte for byte, and its original is renamed into a dated folder beside the old one; nothing is deleted, staged or committed; `--skip-root` leaves the test samples where they are. The frontmatter is NOT changed (emptying `project-root` and `repo` on the move still waits for the USER). A worker builds the script and 15 tests; it never runs it on the real folder. The real run waits for two things: the mod that writes to the old folder is off, and the USER's word. The column of this card still says `blocked`; it is corrected when the build is verified.
* AFTER THE COMMIT (2026-11-18): the main session read tests/test_move_old_drafts.py whole (no mock, data only under tmp_path). The harness review found that `decide()` tests `--skip-root` before it tests that the recorded root is absolute, so a relative root is resolved against the working directory; a fix (the absolute test first, one more test) was dispatched to a worker and is NOT committed when this line is written. The two guards without a test have a card of their own (minted with this line, TRDD-CZRIZMOT). HOW TO SWITCH OFF the mod of the installed mods-expert-developer release before the real run is not known: the card of step 6 (TRDD-DTCZQXNH) says the switch exists only in the newest version; disabling that plugin for the time of the move is the fallback, and it is the USER's action.
* THE CHECK ORDER IS FIXED AND COMMITTED (b21381e, 2026-11-18, TRDD-V6BVJZSK): `decide()` tests that the recorded root is absolute before the skip test. Run by the main session: tests/test_move_old_drafts.py alone, 16 passed; the same file against the script of e623d97 on a scratch copy, 1 failed, 15 passed. THE HELPERS OF THE MOD that read a stored `project-root` (`draftProjectRoot`, `frontmatterValue`, the scope helpers), which the body of this TRDD says are kept until this design is settled, WERE REMOVED in 54244b8: the mover decodes the frontmatter itself. The question of a draft whose recorded project is a deleted worktree is TRDD-HR2XXX8C.
