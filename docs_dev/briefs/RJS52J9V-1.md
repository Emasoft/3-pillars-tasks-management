# RJS52J9V increment 1 brief: the rules texts (main session, 2026-11-20)

R = <workspace>/3-pillars-tasks-management. You edit in R directly (no worktree). Files you may change: R/rules/prrd-design-rules.md, R/rules/references/prrd-design-rules-full.md, R/README.md. Nothing else: the CLI texts in src/ belong to increment 2 (another worker is editing src/lib/pillar/cli.ts now).
Read R/docs_dev/briefs/common-worker-rules.md first and follow it. Read the card: R/design/tasks/*RJS52J9V*.md (whole). It quotes the two USER statements of 2026-11-20 verbatim; they are the source of truth.

## The meaning to carry (from the USER statements)
- Golden: the provenance is the USER. Three paths: the USER adds the rule; the USER asks the main agent to add it (prrdgrep add golden --user); the requirements-drafts mod adds, updates or removes it from a saved draft through a subagent and a classifier model. No agent changes a golden rule on its own, not even the MANAGER.
- Silver: not from the USER. Rules the agent adds on its own: derived rules the USER did not state that a golden rule needs to work, and safeguards that keep the project valid after the golden rule is implemented. Supporting bridges and safety nets.
- Silver rules are to golden rules what derived TRDDs are to TRDDs.

## Exact text for rules/prrd-design-rules.md
1. Layering note, the sentence "In a standalone project the USER owns golden rules and the project's own Claude may revise silver rules." becomes: "In a standalone project golden rules come from the USER and the project's own Claude adds and revises silver rules." (rewrap the blockquote lines).
2. Section "No PRRD.md...", the last sentence (Golden rules come later, ...) becomes:
Golden rules come later, and only from the USER: typed by the USER, added by an agent the USER asked (`{{3P_BIN_DIR}}/prrdgrep add golden "<text>" --user`), or written by the requirements-drafts mod from a saved draft. Silver rules come from the project's own Claude outside the harness (`{{3P_BIN_DIR}}/prrdgrep add silver "<text>"`), the MANAGER inside it.
3. Section "The two tiers": replace its two bullets with these two, then add the paragraph below them (before "Both live as one flat bullet list"):
- **🥇 GOLDEN — what the USER requires.** The provenance of a golden rule is the USER. It reaches the PRRD three ways: the USER adds it; the USER asks the main agent to add it (`--user`); or the requirements-drafts mod adds, updates or removes it from a saved draft, through a subagent and a classifier model. No agent adds, edits, deletes, promotes or demotes a golden rule on its own, not even the MANAGER; an agent that thinks one is wrong asks the USER.
- **🥈 SILVER — what the golden rules imply, added by the agent.** A silver rule does not come from the USER. It states what a golden rule needs but does not say: a prerequisite the golden rule needs to work, or a safeguard that keeps the project in a valid state once the golden rule is implemented. Silver rules are the supporting bridges and safety nets that make a golden rule feasible without breaking the rest of the project. Without a harness the project's own Claude adds, revises and deletes them without asking; in the harness the MANAGER does, every other agent proposes, and team-internal agents route the proposal through their CHIEF-OF-STAFF.

**Silver rules are to golden rules what derived TRDDs are to TRDDs.** A TRDD states a task, and its derived TRDDs carry what that task needs: the prerequisites to finish first (`npt:`) and the effects to handle after (`eht:`). A golden rule states what the USER requires, and its silver rules carry what that requirement needs: the rules that must hold for it to work, and the safeguards against the issues it brings. When a golden rule is added, look for the holes it opens (a conflict with another rule, a state of the project it makes invalid, a missing prerequisite, an effect on code or data) and add a silver rule for each. A silver rule cites the golden rule it supports (`PRRD G<n>`). A conflict between two golden rules is not closed by a silver rule: ask the USER.
4. Section "Authority": the table becomes (keep the markdown table form):
| Actor | GOLDEN | SILVER |
|---|---|---|
| **USER** | edit/add/delete/promote/demote | yes |
| **an agent the USER asked** | the change the USER asked for, with `--user` | as its own role allows |
| **MANAGER** | **NO** change on its own — may only forward the user's intent | add/revise/delete without user approval |
| other agents, in the harness | no change on its own | no — **propose** |
| own Claude, no harness | no change on its own | add/revise/delete |
In the paragraph after the table: "(golden rules are USER-only)" becomes "(a golden rule comes from the USER)", and the last sentence becomes: "Outside the harness the project's own Claude edits silver rules without `--user`; a golden change always needs `--user`, which states that the USER made the change or asked for it. Passing `--user` for a change the USER never asked for forges that provenance."
Change nothing else in this file.

## rules/references/prrd-design-rules-full.md
Make every statement about who may change golden or silver rules say the same as the rule file above, with the smallest edit at each place. Known places (line numbers at HEAD 0ad0143): 4-5 (layering note, same sentence as item 1), 64-80 (the GOLDEN and SILVER sections: golden comes from the USER by the three paths; silver as defined above, and add the derived-TRDD paragraph of item 3 at the end of the SILVER section), 98 (letter column: "golden (from the USER) or silver (agent-derived)"), 216-222 (authority table: same rows as item 4; --user stands for the USER, or an agent the USER asked), 285 (comment "# USER-only" becomes "# the USER, or an agent the USER asked"), 376-377, 435-436, 486-491 (bootstrap: keep the flow; say the USER may also ask the agent to add the golden ones with --user), 506-514. Read the whole file first; fix any other place that says only the USER can type a golden rule.

## README.md
Read lines 1-60. If a sentence says golden rules are USER-only or only the USER adds one, change it to: golden rules come from the USER (added by the USER, by an agent the USER asked, or by the requirements-drafts mod); silver rules are derived rules and safeguards the agent adds. If no sentence says so, change nothing.

## Checks
`fastedit diff` on each file. Run alone, one at a time: R/tests/rules-text.test.mjs, R/tests/installer.test.mjs. Grep R/rules and R/README.md for "USER-only", "immutable to", "only by the USER", "Not even the MANAGER" and list each remaining hit with why it stays. No full suite. No git writes.
