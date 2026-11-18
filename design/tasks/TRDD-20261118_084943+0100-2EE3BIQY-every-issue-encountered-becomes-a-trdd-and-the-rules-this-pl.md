---
trdd-id: 2EE3BIQY
title: Every issue encountered becomes a TRDD and the rules this plugin ships say so
column: design
status: tasked
created: 2026-11-18T08:49:43+0100
updated: 2026-11-18T09:11:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:43+0100
---

# Every issue encountered becomes a TRDD and the rules this plugin ships say so

## Task

USER order (2026-11-18, verbatim): "all issues you encounter must be converted into TRDDs to be solved. do you understand this fundamental rule of the 3-pillars tasks management system?" and, in the next message: "write that rule into the dna of this plugin".

Write the rule into the rules this plugin ships and installs into every session (`rules/trdd-design-tasks.md`, `rules/universal-kanban.md`, their references), so that every agent that works under the 3-pillars system turns each issue it meets into a TRDD card, in the turn it meets it.

## Why this card exists

On 2026-11-18 the main session met about seventeen issues while it built step 2 of TRDD-N1WOZXB3 and recorded them as lines inside the card in work, or only in the conversation. None had a card, so none was on the board and none could be pulled and solved. The cards minted with this one are those issues.

## Open design points (answered before any rule file is written)

1. What counts as an issue: a defect, a failed or flaky check, a tool that misbehaves, a rule that was broken, a risk that was accepted, an open question, a finding of a review.
2. An issue fixed on the spot: does it still get a card (closed with the fix commit), or is the commit enough.
3. An issue owned by another project: a card here that holds the evidence and the report to the owner, or a card in the owner's corpus.
4. The sentence of the shipped TRDD rule that exempts "trivial same-session tasks": how it reads beside the new rule.
5. Where the rule goes so that it cannot be missed: the normative core of the TRDD rule, the card discipline of the kanban rule, or both; and whether the tools can help (a lint finding cannot see an issue that was never written down).
6. The shipped rule files are compared by the installer with known bodies (`rules/known-janitor-bodies.json`) and are covered by tests: what a changed body means for an installed copy.
7. The column and the scope of an issue card. On 2026-11-18 the main session minted eleven issue cards straight into `todo` (so that they can be pulled), although the shipped rule says a new card starts in `backburner`; and it wrote four cards about events of one machine and one session (TRDD-OBG5M6I8, TRDD-579VP8ZQ, TRDD-1OTE1F6C, TRDD-T8J0OPV3) into the PROJECT corpus, where the scope rule would route them to LOCAL. The eleven cards went back to `backburner` on 2026-11-18 (commit f70c3ef), by the shipped rule; the scope of the four cards waits for the USER.

## Acceptance

- [ ] The open design points are answered in this card.
- [ ] The rule is in the shipped rules, in the USER's sense, and quotes the USER's words where the rule file keeps a record of its origin.
- [ ] The installer puts the changed rule into a session, and its tests pass, run as single files.
- [ ] The README says it in one place.

## Approval log

- 2026-11-18T08:49:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Design answers and the rule text (proposed 2026-11-18)

1. Status: PROPOSED by the main session on 2026-11-18; no rule file is changed yet. Only the quoted sentences are the USER's words; every answer below is the reading of the main session, and the USER can overrule it. Points 8 and 9 were missing from the list of open design points and are added here.
2. Point 1 (what counts): anything met during the work that is wrong, fails, is flaky, is unexplained, breaks a rule, is accepted as a risk or is left open. That is: a defect; a failed or flaky check, also when a rerun passes; a tool that misbehaves, also when a workaround exists; a result nobody can explain; a broken rule, also when the agent itself broke it; an accepted risk; an open question; a review finding that is accepted and not fixed in the same change. Not an issue: a mistake of the change being written, fixed before that change is committed; a rejected review finding (it is answered with its reason). OPEN TO THE USER: whether a slip of the agent that had no effect and leaves nothing to change needs a card; until the USER answers, it gets one.
3. Point 2 (fixed on the spot): an issue that is not part of the change being written still gets its card when it is fixed at once; the card is closed with the fix commit in `implementation-commits:` (core steps 8 and 13).
4. Point 3 (another project's issue): a card here that holds the evidence; reporting it to its owner is an outward-facing act and stays with the USER.
5. Point 4 (the exemption of trivial same-session tasks): it stays for tasks; the rule file says in the same place that an issue is never one of them, and that a `TODO:` comment which records an issue carries the id of its card.
6. Point 5 (placement): a new step 16 at the end of the normative core of `rules/trdd-design-tasks.md` (steps 1 to 15 keep their numbers, because `src/lib/trdd-doctor.ts` and `src/lib/trdd-vocabulary.ts` cite core steps 4 and 12 by number (`trdd-vocabulary.ts` only step 12)); half a sentence in its opening Rule line; one sentence in its section Does NOT apply to; one bullet under Card discipline of `rules/universal-kanban.md`; a section, an anti-pattern and two exemption bullets in `rules/references/trdd-design-tasks-full.md`. No tool change belongs to this card: no lint can find an issue that was never written down.
7. Point 6 (installed copies), read in `scripts/install-rules.mjs` lines 273 to 301 on 2026-11-18: an installed copy that nobody edited and that names the same DATA dir is rewritten at the next session start without a backup, also at an unchanged plugin version; an edited copy is backed up first; a copy of the same version that names another existing DATA dir is left. `rules/known-janitor-bodies.json` lists janitor texts only and does not change. No version bump belongs to this card (`plugin.json` says 0.1.0 and the CHANGELOG has an unreleased 0.2.0). On this host the rule copies in force are the janitor's and this plugin is not loaded, so the acceptance box about the installer is met by single test files against a throwaway home, not by a live load.
8. Point 7 (column and scope): an issue card enters like every card, in `backburner` (which now means only not yet approved), with the scope routing of step 1. The four cards about one machine would go to LOCAL, but on 2026-11-18 `git check-ignore -v .claude/local/design/tasks/x.md` exits 1 in this repository: the LOCAL root is not ignored here, so no card moves to LOCAL until that is solved and the USER says so.
9. Point 8 (relation to the card in work): an issue caused by the change of the card in work is its derived card, listed in that card's `eht:`; when the card in work is itself derived, the issue is a sibling in the parent's `eht:` AND in the `blocked-by:` of the card in work, as the shipped reference says (its section on the depth of derived TRDDs); so the work cannot reach `complete` with the issue open; an issue that stops the work goes in `blocked-by:`; an issue only met along the way stands alone. None of the cards minted on 2026-11-18 carries such an edge yet; TRDD-C6XH2LBF, TRDD-YLI825M0 and TRDD-DDSZ9ZTP come from the change of TRDD-4CMN5E0B and are the candidates for the `eht:` of TRDD-N1WOZXB3 and the `blocked-by:` of TRDD-4CMN5E0B. Consequence to weigh before those edges are written: a non-empty `blocked-by:` puts TRDD-4CMN5E0B in `blocked` (core step 6), so its next increment waits until the three are solved.
10. Point 9 (recurrence): search the board first; the same issue as an OPEN card, confirmed by reading that card and not by its title, gets its evidence appended there; a terminal card is frozen, so a new card cites it.
11. TEXT 1, `rules/trdd-design-tasks.md`, the opening Rule line: after `deferred-work design note` insert `, and every issue met while working (step 16),`.
12. TEXT 2, same file, a new step 16 after step 15: **Every issue met while working becomes a TRDD, in the turn it is met.** USER, 2026-11-18: "all issues you encounter must be converted into TRDDs to be solved." An issue is anything met during the work that is wrong, fails, is flaky, is unexplained, breaks a rule, is accepted as a risk or is left open: a defect, a failed check, a tool that misbehaves, an open question, a review finding that is accepted and that the same change does not fix. Mint its card at once, name the id in the reply, then go on. A line in the card in work, a chat sentence, a report, a commit message, a memory note or a `TODO:` comment is NOT a substitute: none of them is on the board, so none can be pulled and solved. Not an issue: a mistake of the change being written, fixed before that change is committed. The same issue as an OPEN card (verified, not guessed from a title): append the evidence there; a terminal card is frozen, so mint a new card that cites it. An issue caused by the card in work is its derived card (step 9: in its `eht:`; when the card in work is itself derived, in the parent's `eht:` and in its own `blocked-by:`); one that stops the work goes in its `blocked-by:`; any other stands alone. The card enters like every card (`backburner`, scope by step 1). The cases (fixed on the spot, another project's issue): the reference.
13. TEXT 3, same file, section Does NOT apply to: after `they need no TRDD).` insert the sentence: An ISSUE is never one of these: it gets its card however small it is, and a `TODO:` comment that records one carries its `TRDD-<id8>` (step 16). The last sentence of the section becomes: This rule is for **non-trivial design tasks, and for every issue met while working,** that must survive as tracked project artifacts.
14. TEXT 4, `rules/universal-kanban.md`, Card discipline, a new last bullet: **Every issue is a card.** An issue met while working is minted as a TRDD in the turn it is met (`trdd-design-tasks.md` step 16). An issue that is not on the board cannot be pulled, so it is not being solved.
15. TEXT 5, `rules/references/trdd-design-tasks-full.md`: a new section `Every issue met while working becomes a TRDD` after the section `Reports are evidence; decisions become TRDDs`. It holds the USER's two sentences verbatim, one line that says everything else in the section is the reading of the agent that wrote it, the origin (a session that left about seventeen issues as lines in one card or in chat), and points 1, 2, 3, 7, 8 and 9 above as its paragraphs. A new anti-pattern: recording an issue only as a line in the card in work, in chat, in a report or in a commit message. The exemption bullets `Trivial TODOs` and `Inline code comments / TODOs` each get the half of TEXT 3 that fits it.
16. TEXT 6: one test in `tests/rules-text.test.mjs` that fails when step 16, the USER's sentence, the pointer in the kanban rule or the section of the reference is missing; one line in the README where the installed rules are listed; one entry under 0.2.0 in the CHANGELOG.
17. Addition to point 6: the README says that rule installation may be withheld while the ai-maestro-janitor plugin is installed at user scope (the coexistence gate; its removal is tracked by TRDD-QOTJU5XU). That is the case on this host, so here the new text reaches a session only through the tests, or after that gate is removed.
