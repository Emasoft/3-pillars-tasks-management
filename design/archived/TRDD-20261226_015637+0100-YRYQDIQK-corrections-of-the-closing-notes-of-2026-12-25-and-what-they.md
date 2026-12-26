---
trdd-id: YRYQDIQK
title: corrections of the closing notes of 2026-12-25 and what they left open
column: complete
status: archived
created: 2026-12-26T01:56:37+0100
updated: 2026-12-26T16:54:29+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: manager
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T01:56:37+0100
---

# corrections of the closing notes of 2026-12-25 and what they left open

Corrections of what the main agent wrote on 2026-12-25, when 39 TRDDs were closed in one evening. They stand here because an archived TRDD takes no change.

- TRDD-DXKVPO0J says that the header holds the bare id. The shipped reference shows `TRDD-<ID>` in npt, eht, derived-trdds and parent-trdd, and the bare form broke `new --derived` for every parent from commit ec344c24 on: the parent could not list the new TRDD, so it was not made. No release has that commit. Since 2026-12-26 `set` and `new` write the documented form, and a test makes derived TRDDs of both kinds.
- The message of commit ec344c24 says that the new tests passed, 20 of 20 in four files. A fifth new file, tests/documented-commands.test.mjs, had last run before its fixture and the README were changed.
- The message of commit 9f1064aa says thirty TRDDs; it was 27, and three followed in the next commit.
- TRDD-7UVVT1Q8 says that the main agent made the review it waited for. On 2026-12-25 only its ticked boxes and two test files had been looked at.
- TRDD-IYUI457P has a box "The USER has said whether the four issues are filed and fixed". The USER had not said it of these four. The main agent ticked it on the word of the USER of 2026-11-28, "decide yourself on the remaining issues" (quoted on TRDD-FUPWC09X).
- TRDD-GSRPMTMG asked for a corrected command in each refusal over the command line. Built was the case of one misspelled option or column. A wrong --rule, --min-severity, --task-type or --zone gave none.
- TRDD-2O8HNC2Y asked for a check of the stated exit code. The documents state no exit code beside a command, so the test checks that the tool understands the command.
- TRDD-J8K7NWG5 names an env of kanbangrep. There is none, on purpose: it has no index, no registry entry and no state that would need explaining.
- docs/header-guard.md said that every part of the guard had been taken out with a test failing each time. On the committed guard two of 22 removals went unnoticed at first; one has a case of its own since 2026-12-26, the other is held by tests/write-verbs-locks.test.mjs.

## Acceptance

- [x] new --derived works for both kinds and every spelling of the parent, held by a test, and the whole Node suite passes
- [x] tests/documented-commands.test.mjs has run on the committed tree and passes
- [x] the review of TRDD-7UVVT1Q8 is made and its result stands here
- [x] a misspelled value of --rule, --min-severity, --task-type and --zone ends with the corrected command too
- [x] docs/header-guard.md says what the removals of 2026-12-26 showed

## Notes

- 2026-12-26, the review of TRDD-7UVVT1Q8, each point against the code of today: (1) tests/gray-matter-single-import.test.mjs forbids a second import; (2) package.json and the lock file name 4.0.3 exactly; (3) refuseLanguageFence strips unprintable characters before it names the language; (4) tests/frontmatter-no-exec.test.mjs, which passes; (5) and (6) tried: show --json gives 1, true, a date and 0x10 as text and keeps gh:x/y#3, TRDD-12 and other:TRDD-BBBB2222 as written; (7) line 60 of the help. All seven hold.
- 2026-12-26: the whole Node suite ran on the tree with the corrected id form: 1,825 of 1,828 passed, tests/documented-commands.test.mjs with them. The three that failed were pins of what had changed on 2026-12-25 (stdin for a lone dash, the new lines of env, a column filter that a search honours); an empty stdin was accepted as a text and is refused now.
- 2026-12-26: box 1 was ticked too early and is open again: the one whole run gave 1,825 of 1,828, and after the corrections only the five files concerned ran. It is ticked when a whole run on the committed tree is green.
- 2026-12-26: questions that a TRDD left to the USER and that the main agent answered on 2026-12-26 in the USER's place, on the order of 2026-12-25 to decide all issues on verified facts: TRDD-R3QPDBAM (may the main session close a TRDD about its own breach of a USER ruling alone: answered yes; does the answer about MEMORY.md stand: yes), TRDD-QDXML127 (a slip without effect needs no TRDD), TRDD-3ADY4QB5 (an archived parent keeps its finding), TRDD-JEYSRYVK (the nine values of task-type stay). The USER was told of them on 2026-12-26 and can change each; a change gets a new TRDD, because these are archived.
- 2026-12-26: the list above was not complete. Also answered in the USER's place: TRDD-B96KOJGE (no verb redacts a path in an archived TRDD; the USER may still choose one of its two verbs) and the review of the rule text of TRDD-JEYSRYVK, which waited for the USER's word on the wording. The answer about MEMORY.md on TRDD-R3QPDBAM rests on the text of the memory rules; whether a hook refuses such an edit was not tried. The finding that TRDD-3ADY4QB5 leaves is an error of lint, not a warning: lint of this project ends with exit 1 until the open prerequisite of the archived TRDD is finished.
- 2026-12-26: answers in the USER's place inside the running batch of small fixes, not merged yet: TRDD-HR2XXX8C (a draft of a deleted worktree goes with its repository, when that still exists), TRDD-4V38JD1B (a rule with a created stamp in the future can still be changed, and lint reports the stamp), TRDD-J29UO1OT (no session id is read while handoffs.save is off). Still open for the USER: TRDD-53PCVAL1 (does the observation go to the owner of the review plugin) and TRDD-44VKC4GW (what becomes of the registered 8jxc-probe folder).
- 2026-12-26, on the nineteen TRDDs closed in cde3be9e: (1) they name ccc10f95 alone, and the rebuilt programs with the changed help and messages are in 02ccfc7d; (2) TRDD-2VWB5W24: step 20 of the rule reads golden rule G86.3 so that the review of a design happens in the column design_ai_review, while the rule says that a TRDD leaves the column design only after the review; the USER can say that the literal reading holds; (3) TRDD-XRUHNU23 asked for a place that a session reads before it edits, and docs/worker-common-rules.md was none until CLAUDE.md named it, on the same day; (4) TRDD-YRUHOPQ9: the claim about yarn scripts was checked with a search for the word yarn over src, bin, docs, rules, scripts, hooks and README.md only after it was closed, and it holds.
- 2026-12-26, on the six TRDDs of the third set: each of them names cb32da3f, 72105d8d and 35f79b28. The code is in cb32da3f, the new headings in 35f79b28, and 72105d8d holds only the test of TRDD-16S4BFQT. The rebuilt programs come with the commit after them that changes bin/lib. TRDD-44VKC4GW says that no reader uses a scratch entry any more; index-verify --all still did, and was changed on the same day.
- 2026-12-26, on TRDD-LE2XG0CA: it names 7ff973b6 and 7b216c6d; the citations of hooks/index.ts and hooks/permission-mode/logic.ts are in 7edcaf97. It was closed before the test files of permission-mode had run on that change; they ran after it, see the next line of this list or its absence.
- 2026-12-26: the two test files of permission-mode ran on that change, each alone: 41 and 20 pass, 0 fail.
2026-12-26: GitHub's Linux job on the committed tree dfaa00c of the branch release/0.5.0 passed the whole Node suite and all tests of the mods; here the suite gave 1,868 of 1,868 on the tree before the last fixes of kanbangrep.

## Approval log

- 2026-12-26T01:56:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T16:54:29+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the whole suite is green on the committed tree. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
