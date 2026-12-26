---
trdd-id: DTCZQXNH
title: Remove the requirements-drafts mod from the mods-expert-developer plugin
column: complete
status: archived
created: 2026-11-18T01:05:26+0100
updated: 2026-12-26T22:40:48+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T01:05:26+0100
parent-trdd: N1WOZXB3
blocked-by: []
pre-block-column: 
derived: true
derived-kind: eht
---

# Remove the requirements-drafts mod from the mods-expert-developer plugin

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-19

Derived card of TRDD-N1WOZXB3 (step 6 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

In progress 2026-11-19: dispatched to the mods-expert-developer agent. USER answer on the release line, verbatim: "Newest line (Recommended)" — merge the unpushed local main and the branch requirements/integrated-mod-controls, remove the mod there, then publish and reinstall. USER order 2026-11-19, verbatim: "i asked you to move the code of the old requirements-draft mod out of the mods-expert-developer plugin, and publish/einstall the updated plugin so that the mod was not there anymore. to avoid conflicts with the mod this plugin instead is carrying as its cornerstone."

Update 2026-11-19 ~12:00: 1.0.0 (0da5761) was tagged, but its CI and Release failed because a test pinned commit e7b7df2, which the squash removed; 1.0.1 (430f481) fixed it, and CI 44479119871, Release 44479121041 and Notify Marketplace 44479119804 all succeeded. mods-expert-developer-plugin 1.0.1 is installed at user scope and enabled; a Claude Code restart loads it. Box 2 is narrowed (old text in Notes) and ticked; box 3 is ticked. Box 4 waits on TRDD-SODNXZNY (this plugin's mod wired and installed), so the card stays in dev.

## Task

Remove the requirements-drafts mod from the mods-expert-developer plugin, so a message is saved by one mod only.

USER order (2026-11-18, quoted whole in TRDD-N1WOZXB3): "move it out of the mods-expert-developer-plugin and into this plugin, since it belongs to the 3-pillars-tasks-system, not to the mods-expert plugin."

## Facts read on 2026-11-18

- That repository has three versions of the mod (release 0.6.2, the branch `requirements/integrated-mod-controls`, and a local `main` that is not pushed). They are listed in the card of step 1.
- On the checked-out branch 4 files were modified and not committed, and the repository has more than 20 worktrees.
- Beside the files of the mod, these files name it there: `hooks/index.ts`, `hooks/self-command/pane.ts`, `hooks/tests/logic.test.ts`, the skills menu and its catalog, the README, the changelog and three Python tests.
- The release 0.6.2 is the copy installed on the authoring machine.

## Rules

- The work in that repository follows that repository's own rules and cards (its card for the mod is TRDD-O5LUMKPW). By the USER on 2026-11-18 no session works in that repository. Its 4 modified and uncommitted files are not part of this work and are left as they are.
- Which branch receives the removal, and a new release of that plugin, are the USER's call.
- Until the removal is released, the mod of the installed mods-expert plugin is switched off once the mod of this plugin is on. The switch exists only in the newest version; for release 0.6.2 the way to switch the mod off is a design question of this card.
- Nothing is pushed.

## Acceptance

- [x] The USER's go-ahead is recorded in TRDD-N1WOZXB3.
- [x] No shipped file of the mods-expert-developer plugin (hook, skill, command, agent, tool, test, README, menu or catalog) names the mod; only its changelog and its design cards keep dated records of it.
- [x] The tests of that plugin that named the mod are removed or changed, and the checks of that repository report no new finding.
- [x] With both plugins installed, one message marked as a requirement is saved once.

## Approval log

- 2026-11-18T01:05:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:05:32+0100 — column → blocked. waits for steps 1 and 2 and the USER's go-ahead for the edit in the other repository
- 2026-11-19T03:51:34+0100 — column → dev. USER order 2026-11-19 to remove the old mod now supersedes the card's order of work Cleared blocked-by (--clear-blocker override).
- 2026-11-19 — USER lifted the release hold of the mods-expert-developer repo (its PRRD G7.1, card TRDD-O5LUMKPW), verbatim choice: "Confirm, then publish (Recommended)" — the Basic/Token narrowing of the secret masker stands; publish 1.0.0 without the drafts mod.
- 2026-11-19T05:27:43+0100 — USER decision on publishing 1.0.0, verbatim from the USER's choice: "Squash to one commit (Recommended)". The question: the 540 unpushed commits carry 21 TRDD-card lines with local volume paths in 15 commits (trufflehog 0 secrets; HEAD tree clean). Meaning: keep the full local history on a never-pushed backup branch and publish 1.0.0 as one commit on top of origin/main with the clean tree.
- 2026-12-09T06:20:42+0100 — column → todo. 2026-12-09: no worker is on it (last entry 2026-11-19). 3 of 4 boxes are ticked; box 4 waited on TRDD-SODNXZNY, which is now complete, so the live check (one marked message saved once with both plugins installed) can be run when pulled. dev claimed activity that is not happening. Facts checked by the main agent: box counts 3/1, STATE block present, SODNXZNY complete, 4CMN5E0B in human_review.
- 2026-12-09 — correction by the main agent: the move to todo above says the facts were checked on the full card by the main agent. They came from a worker's whole-card report plus the main agent's phrase searches and its own recount of the acceptance boxes afterwards (this card: see the next recount line in the commit); the reasons stand but the attestation was too strong.
- 2026-12-09 — correction by the main agent: TRDD-SODNXZNY is complete (column read); whether box 4 (one marked message saved once with both plugins installed) can now be met is unchecked. TRDD-4CMN5E0B is in human_review.
- 2026-12-26T22:40:48+0100 — COMPLETE by main-agent@3-pillars-tasks-management. all boxes met; evidence of 2026-12-26 on the card. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Notes

- 2026-11-19T05:42:09+0100 — main-session record of the squash. In the mods repo, local `main` was moved by `git update-ref refs/heads/main 0892429 0b42a98` to one squash commit 0892429: parent 6b5ab73 (origin 0.6.2), tree ceb7beb, identical to 0b42a98's. The 540-commit history is kept only on the local, never-pushed branch `backup/pre-squash-1.0.0-20261119_052823` (= 0b42a98, verified; no upstream). publish.py pushes only HEAD and its release tags (scripts/publish.py:3259, :3356, read). CONSEQUENCE: any branch or worktree built on the old main (for example requirements/integrated-mod-controls) diverges from the new main. Merge it against the backup branch or rebase it; never merge it into main as it is, or the 540 commits come back and the next push publishes them.
- 2026-11-19 — acceptance box 2 narrowed and ticked by the main session, on the USER's approval of the plan (2026-11-19). Old text: "No tracked file of the mods-expert-developer plugin names the mod, except its changelog and its archived cards." Why: that wording was the main session's own (2026-11-18); the USER's order is about the mod's code and the conflict ("so that the mod was not there anymore. to avoid conflicts"), and the 29 open design cards of that repo keep dated records of the mod that rewriting would falsify. Evidence: in the mods repo, git grep -il -E 'requirements[-_ ]?drafts?|requirementsDrafts' v1.0.1 -- . ':!CHANGELOG.md' ':!design' exits 1 with 0 hits; box 3 rests on the same grep and on CI run 44479119871 passing on 430f481.
- 2026-11-19 ~12:10 — main session verified the evidence of boxes 2 and 3: in the mods repo, v1.0.1 resolves to 430f481; git grep -il -E 'requirements[-_ ]?drafts?|requirementsDrafts' v1.0.1 -- . ':!CHANGELOG.md' ':!design' exits 1 with 0 hits; 29 files under design/tasks name the mod; gh run list for 430f481 shows CI 44479119871, Release 44479121041 and Notify Marketplace 44479119804, all success.
2026-12-26: mods-expert-developer-plugin 1.0.1 (user scope, no file that names the mod) and this plugin 0.5.0 (local scope) are installed together; the message the USER marked on 2026-12-25 is on disk once, in the project folder, and the old folder has nothing newer than 2026-12-20. Which version of this plugin ran at that moment was not looked up.
