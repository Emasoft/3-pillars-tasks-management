---
trdd-id: H4MWHRP0
title: user-scope rules and skills require a PRRD before rules specs or TRDDs but forbid creating one without user requirements
column: blocked
status: tasked
created: 2026-11-03T23:08:01+0100
updated: 2026-12-19T10:18:57+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T23:08:01+0100
implementation-commits: [07a2d6f, 2a803bc, 60f5500, 675d67b]
blocked-by: [decision:user — plan decision D7 on taking over the three hand-written rule files]
pre-block-column: todo
blocker-probe: grep -c '^- USER ruling:' design/tasks/TRDD-20261103_230801+0100-H4MWHRP0-user-scope-rules-and-skills-require-a-prrd-before-rules-spec.md
blocker-holds-if: not-match:^[1-9]
---

# user-scope rules and skills require a PRRD before rules specs or TRDDs but forbid creating one without user requirements

## Approval log

- 2026-11-03T23:08:01+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-03T23:34:21+0100 — column → approval. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-11-03T23:34:21+0100 — column → design. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-11-03T23:34:21+0100 — column → design_ai_review. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-11-03T23:34:22+0100 — column → design_human_review. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-11-03T23:34:22+0100 — column → todo. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-11-03T23:34:22+0100 — column → verify_assumptions. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-11-03T23:34:22+0100 — column → plan. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-11-03T23:34:22+0100 — column → dispatch. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-11-03T23:34:22+0100 — column → dev. USER directive 2026-11-03: prrdgrep init --scope project|local|user
- 2026-12-18T23:54:07+0100 — column → todo. the port and its comparison are work in this repository and need no decision. Cleared blocked-by (--clear-blocker override).
- 2026-12-19T01:24:33+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
- 2026-12-19T01:24:36+0100 — column → blocked. the governance rule file waits on plan decision D7.

## USER directive

USER 2026-11-03, verbatim: "also the current rules and skills instlled at user scope are producing a catch-22 type of blocking loop, since they require an existing prrd.md to create new rules or to apply them converting in specs and in TRDDs, but at the same time they forbid to create a prrd.md without having fixed requirements first from the user. the agents are stuck in the loop and remain idle."
USER 2026-11-03, verbatim: "the rules should explicitly cover the case of zero prrd.md files or even missing design folder at all, and must instruct the agents to run `prrdgrep init --scope project` command to start and creating some empty folders with empty prrd.md files. the same for scope local and user."
USER 2026-11-03, verbatim: "yes, you have the permission to edit the rules. but remember that those files must be integrated in the plugin and copied/deployed in the rules folder of ~/.claude  every time the plugin is installed or updated."

## Done when

- [ ] every rule, reference and skill text that requires an existing PRRD, and every text that forbids creating one, is located (file:line and the repo that ships it)
- [ ] a bootstrap path exists that no rule forbids: an agent can create a PRRD with no golden rules, so work never waits on a PRRD that does not exist
- [ ] the fix lands in the repo that ships each file, not only in the installed copy
- [ ] verified by a fresh session with no PRRD that is not left idle
- [x] prrdgrep init --scope project|local|user creates that scope design folder tree (requirements, specs, proposals, tasks, archived) and a PRRD.md with no rules, only the two tier headings add writes under, at the scope root (project: <project-root>/design; local: <project-root>/.claude/local/design; user: the janitor DATA design folder)
- [x] init never overwrites: an existing PRRD.md or folder is left byte-identical and reported, exit 0
- [ ] the rules and their full references cover no PRRD.md and no design folder explicitly, and tell the agent to run prrdgrep init --scope <scope> and carry on
- [x] tests with mutations for each scope
Interpreted 2026-11-03: "empty prrd.md" means a PRRD with no rules but the two tier headings, so add can write; add also inserts a missing tier heading itself, so a zero-byte PRRD.md works too. The USER may overrule.
- [x] init resolves each scope root through the same resolver the three tools use (no hard-coded paths), so C10 TRDD-0ZCS7AHD changes them in one place
- [x] local-scope init makes sure .claude/local/ is gitignored, and init creates no dot folder beyond the scope root
- [x] a zero-rule PRRD passes prrdgrep lint and validate, and prrdgrep env detects it as a corpus
- [x] prrdgrep --help labels G12.1 as the ai-maestro PRRD rule it is, not as this project golden rule
- [x] with no corpus, prrdgrep exits 2 with the hint that prrdgrep init --scope <scope> creates an empty PRRD and that until then the project has no project rules
- [x] --scope user creates ~/.claude/3-pillars/ and its design/ when the root is the DD6 default (never ~/.claude itself), or only design/ under a PILLARS_USER_DESIGN_DIR parent, and refuses clearly when that parent is absent (60f5500)
Janitor rule text: branch fix/prrd-bootstrap-init in the worktree <code folder>/AI-MAESTRO-JANITOR/ai-maestro-janitor-wt-prrd-init (from 28849c5d, not pushed; remove with git -C <janitor checkout> worktree remove <that dir> and git branch -D fix/prrd-bootstrap-init). The installed prrdgrep is the ai-maestro copy (lib/pillar/cli.ts), owned by the supervising session: init reaches agents only after a publish and install, or that mirror.
- [ ] every rule file this card changes, including governance-trdd-kanban.md, lives in this plugin rules/ (USER directive on TRDD-53GAE0MO; it replaced the janitor home) and is installed into ~/.claude at every install and update
- [x] init --scope user works on a fresh host (proved by the unit tests, which run the CLI with a fresh temporary HOME; no live smoke here, because this host has the janitor DATA/design and would test the legacy rung): it creates the DD6 root ~/.claude/3-pillars/design unless a legacy janitor DATA/design already holds the USER cards (60f5500; the 2a803bc rung (b) change was reverted after review)
- [x] after init, trddgrep new without --author works: the PRRD init writes carries the project-id key trdd-identity reads (smoke: exit 2, no project-id in its PRRD) (2a803bc, YAML-ambiguous ids refused in 60f5500)
- [ ] the janitor branch fix/prrd-bootstrap-init is never merged; its text (698782e4, 127926b5, and the governance-trdd-kanban.md commits a17f2148, 23c434db, 15a3f0f5) is ported into this plugin rules/ in migration plan phase P1, after which the worktree can be removed with the USER word
Smoke 2026-11-03 (orchestrator, dist build of 07a2d6f in a scratch git repo): bare prrdgrep exit 2 with the no-PRRD hint; init --scope project exit 0; add silver exit 0 (S1.1); lint exit 0. The installed prrdgrep (ai-maestro copy) was not tested.
- [x] initPrrdScope takes the home (or the resolved root kind) from its caller instead of reading os.homedir() again, so a caller that passes an explicit home to userDesignRoot gets the DD6 creation, not the override refusal (review of 60f5500)
- [x] in a linked git worktree, init records the main project name as project-id, not the worktree folder name (review of 2a803bc and 60f5500)
675d67b (2026-11-04): the CLI reads the home once and passes it to userDesignRoot and initPrrdScope (home is now required); project-id comes from the main checkout through git rev-parse --git-common-dir (the parent of a .git common dir, otherwise the toplevel). Both reproduced first, 2 tests with mutations (reports_dev/smart-worker/20261104_025732+0100-h4mwhrp0-followups.md); orchestrator run 224/224, typecheck 27 baseline.
Review of 675d67b (2026-11-04):
- known gap: a worktree of a BARE repo (common dir project.git or .bare) still gets the worktree folder name, because only a common dir named .git maps to its parent; a submodule correctly keeps its own toplevel;
- noted: a PRRD already created inside a worktree keeps its old project-id, because init keeps an existing file;
- noted: GIT_DIR set by a hook, and git older than 2.13 (relative --git-common-dir from a subfolder), could skew the path; --path-format=absolute (git 2.31+) would remove the second;
- no change needed: os.homedir() honours HOME on POSIX, so the CLI behaves as before.

## Seen in the repository of this plugin (2026-11-18)

The repository of this plugin itself has no `design/requirements/PRRD.md`, so each mint of a TRDD there prints "no project-id". That has a TRDD of its own, TRDD-L1M4KRNF, which is to run `prrdgrep init --scope project` of this repository's build there, after the checks it lists.

## Notes

2026-12-18 main agent: the cross-repo blocker looks stale. The card itself records that a USER directive moved the rule files into this plugin rules/, that the janitor branch is never merged and that its text is ported here. Check that port and the ai-maestro files before asking the USER for any cross-repo authorization.
2026-12-18 main agent: corrects the note above, which said a directive moved the rule files. The card names this plugin rules/ as their home, but the port box and the box about rules living here are unchecked, so the port is open and the card stays blocked. Check rules/ for the ported text before asking the USER for any cross-repo authorization.
2026-12-18 main agent: a markdown search of rules/ found the prrdgrep init text in four rules files. It was not compared with the commits this card lists, so the port is still unchecked. Next step for the main agent is that comparison. The USER is asked about ai-maestro only if it shows a file there that still needs a change.
2026-12-18 main agent: the rule text to port is in the janitor commits 698782e4 127926b5 a17f2148 23c434db 15a3f0f5 on branch fix/prrd-bootstrap-init, including governance-trdd-kanban.md, which was not among the four rules files the search found. Compare those commits with rules/. No authorization is needed for that, so the card leaves blocked.
2026-12-18 main agent: the port is itself an item of plan phase P1 (migration plan line 46), so P1 is the work and not a prerequisite, and it runs as derived cards under TRDD-53GAE0MO. The box that locates every text and its repository is the step that covers ai-maestro, which the janitor comparison cannot. Contact with ai-maestro is decision D6 on TRDD-53GAE0MO, still open for the USER, so this card may return to the USER.
- 2026-12-19 main agent: corrects the two notes above. The six-file port is recorded on TRDD-DZRRWNRH and the janitor text was not compared with rules/ again. governance-trdd-kanban.md was held back under plan decision D7, which is the USER's and has no recorded answer, and TRDD-KNXQ5OYR asks for the USER's approval of an exact diff before that file is edited. The card goes back to blocked.
- 2026-12-19 correction of a wrong reason given in a status message: the three rule files are held in this plugin's rules/ (inside the project), and the block is plan decision D7 on governance-trdd-kanban.md, which is the USER's with no recorded answer; TRDD-KNXQ5OYR asks the USER to approve an exact diff before that file is edited. Read whole today. Still the USER's.
