---
trdd-id: H4MWHRP0
title: user-scope rules and skills require a PRRD before rules specs or TRDDs but forbid creating one without user requirements
column: dev
status: tasked
created: 2026-11-03T23:08:01+0100
updated: 2026-11-03T23:34:22+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T23:08:01+0100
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

## USER directive

USER 2026-11-03, verbatim: "also the current rules and skills instlled at user scope are producing a catch-22 type of blocking loop, since they require an existing prrd.md to create new rules or to apply them converting in specs and in TRDDs, but at the same time they forbid to create a prrd.md without having fixed requirements first from the user. the agents are stuck in the loop and remain idle."
USER 2026-11-03, verbatim: "the rules should explicitly cover the case of zero prrd.md files or even missing design folder at all, and must instruct the agents to run `prrdgrep init --scope project` command to start and creating some empty folders with empty prrd.md files. the same for scope local and user."
USER 2026-11-03, verbatim: "yes, you have the permission to edit the rules. but remember that those files must be integrated in the plugin and copied/deployed in the rules folder of ~/.claude  every time the plugin is installed or updated."

## Done when

- [ ] every rule, reference and skill text that requires an existing PRRD, and every text that forbids creating one, is located (file:line and the repo that ships it)
- [ ] a bootstrap path exists that no rule forbids: an agent can create a PRRD with no golden rules, so work never waits on a PRRD that does not exist
- [ ] the fix lands in the repo that ships each file, not only in the installed copy
- [ ] verified by a fresh session with no PRRD that is not left idle
- [ ] prrdgrep init --scope project|local|user creates that scope design folder tree (requirements, specs, proposals, tasks, archived) and a PRRD.md with no rules, only the two tier headings add writes under, at the scope root (project: <project-root>/design; local: <project-root>/.claude/local/design; user: the janitor DATA design folder)
- [ ] init never overwrites: an existing PRRD.md or folder is left byte-identical and reported, exit 0
- [ ] the rules and their full references cover no PRRD.md and no design folder explicitly, and tell the agent to run prrdgrep init --scope <scope> and carry on
- [ ] tests with mutations for each scope
Interpreted 2026-11-03: "empty prrd.md" means a PRRD with no rules but the two tier headings, so add can write; add also inserts a missing tier heading itself, so a zero-byte PRRD.md works too. The USER may overrule.
- [ ] init resolves each scope root through the same resolver the three tools use (no hard-coded paths), so C10 TRDD-0ZCS7AHD changes them in one place
- [ ] local-scope init makes sure .claude/local/ is gitignored, and init creates no dot folder beyond the scope root
- [ ] a zero-rule PRRD passes prrdgrep lint and validate, and prrdgrep env detects it as a corpus
- [ ] prrdgrep --help labels G12.1 as the ai-maestro PRRD rule it is, not as this project golden rule
- [ ] with no corpus, prrdgrep exits 2 with the hint that prrdgrep init --scope <scope> creates an empty PRRD and that until then the project has no project rules
- [ ] --scope user creates only design/ under the user root the resolver returns, and refuses clearly when that root is absent (it is another plugin data folder)
Janitor rule text: branch fix/prrd-bootstrap-init in the worktree /Volumes/EmaUITEK4TBSSD/Code/AI-MAESTRO-JANITOR/ai-maestro-janitor-wt-prrd-init (from 28849c5d, not pushed; remove with git -C <janitor checkout> worktree remove <that dir> and git branch -D fix/prrd-bootstrap-init). The installed prrdgrep is the ai-maestro copy (lib/pillar/cli.ts), owned by the supervising session: init reaches agents only after a publish and install, or that mirror.
- [ ] every rule file this card changes, including governance-trdd-kanban.md (which no repo shipped), lives in the janitor repo rules/ and is copied to ~/.claude/rules on every janitor install and update (the deploy code path and a test named)
