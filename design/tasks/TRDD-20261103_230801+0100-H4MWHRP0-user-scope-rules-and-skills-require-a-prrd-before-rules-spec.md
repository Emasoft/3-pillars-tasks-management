---
trdd-id: H4MWHRP0
title: user-scope rules and skills require a PRRD before rules specs or TRDDs but forbid creating one without user requirements
column: backburner
status: tasked
created: 2026-11-03T23:08:01+0100
updated: 2026-11-03T23:18:27+0100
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

## USER directive

USER 2026-11-03, verbatim: "also the current rules and skills instlled at user scope are producing a catch-22 type of blocking loop, since they require an existing prrd.md to create new rules or to apply them converting in specs and in TRDDs, but at the same time they forbid to create a prrd.md without having fixed requirements first from the user. the agents are stuck in the loop and remain idle."
USER 2026-11-03, verbatim: "the rules should explicitly cover the case of zero prrd.md files or even missing design folder at all, and must instruct the agents to run `prrdgrep init --scope project` command to start and creating some empty folders with empty prrd.md files. the same for scope local and user."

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
